import { Injectable, Logger, HttpException, HttpStatus } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { ConfigService } from '@nestjs/config';
import axios from 'axios';
import { CreateReviewDto } from './dto/review.dto';
import { TenantHelper } from '../common/utils/tenant-helper';

@Injectable()
export class ReviewsService {
    private readonly logger = new Logger(ReviewsService.name);
    private readonly hotelName: string;
    private readonly googleApiKey: string;

    constructor(
        private prisma: PrismaService,
        private configService: ConfigService,
    ) {
        this.googleApiKey = this.configService.get<string>('GOOGLE_PLACES_API_KEY') || '';
        this.hotelName = this.configService.get<string>('HOTEL_NAME') || 'Grand Kaptan Hotel Alanya';
    }

    async findAll(user: any, platform?: string) {
        const where: any = {};
        TenantHelper.applyCompanyFilter(where, user);

        if (platform) {
            where.platform = platform;
        }

        const reviews = await this.prisma.review.findMany({
            where,
            orderBy: { date: 'desc' },
            take: 1000,
        });

        // Calculate stats
        const total = reviews.length;
        const ratings = reviews.map((r) => r.rating);
        const average = total > 0 ? ratings.reduce((a, b) => a + b, 0) / total : 0;
        const positive = reviews.filter((r) => r.rating >= 4).length;
        const negative = reviews.filter((r) => r.rating <= 2).length;

        return {
            reviews,
            stats: {
                total,
                average: Number(average.toFixed(2)),
                positive,
                negative,
            },
        };
    }

    async create(dto: CreateReviewDto, user: any) {
        return this.prisma.review.create({
            data: {
                ...dto,
                companyId: user.effectiveCompanyId || user.companyId
            },
        });
    }

    async updateResponse(id: string, response: string, user: any) {
        const where: any = { id };
        TenantHelper.applyCompanyFilter(where, user);

        const check = await this.prisma.review.findFirst({ where });
        if (!check) throw new Error('Review not found');

        return this.prisma.review.update({
            where: { id: check.id },
            data: { response },
        });
    }

    async fetchGoogleReviews(user: any) {
        if (!this.googleApiKey) {
            throw new HttpException('Google API key not configured', HttpStatus.BAD_REQUEST);
        }

        try {
            // 1. Search for the place
            const searchRes = await axios.get(
                'https://maps.googleapis.com/maps/api/place/textsearch/json',
                {
                    params: {
                        query: this.hotelName,
                        key: this.googleApiKey,
                    },
                },
            );

            if (searchRes.data.status !== 'OK' || !searchRes.data.results.length) {
                this.logger.warn(`Google Search failed. Status: ${searchRes.data.status}, Message: ${searchRes.data.error_message || 'None'}`);
                throw new HttpException(`Hotel not found on Google (${searchRes.data.status})`, HttpStatus.NOT_FOUND);
            }

            const placeId = searchRes.data.results[0].place_id;

            // 2. Get place details with reviews
            const detailsRes = await axios.get(
                'https://maps.googleapis.com/maps/api/place/details/json',
                {
                    params: {
                        place_id: placeId,
                        fields: 'name,rating,user_ratings_total,reviews',
                        key: this.googleApiKey,
                        language: 'tr',
                    },
                },
            );

            if (detailsRes.data.status !== 'OK') {
                throw new HttpException(
                    `Google API error: ${detailsRes.data.status}`,
                    HttpStatus.INTERNAL_SERVER_ERROR,
                );
            }

            const googleReviews = detailsRes.data.result.reviews || [];
            const hotelName = detailsRes.data.result.name;

            let savedCount = 0;
            for (const review of googleReviews) {
                const effectiveCompanyId = user.effectiveCompanyId || user.companyId;
                const externalId = `google_${review.time}_${effectiveCompanyId}`;

                // Check if exists
                const existing = await this.prisma.review.findUnique({
                    where: { externalId },
                });

                if (!existing) {
                    await this.prisma.review.create({
                        data: {
                            externalId,
                            platform: 'google',
                            guestName: review.author_name || 'Anonim',
                            rating: review.rating || 5,
                            content: review.text || '',
                            date: new Date(review.time * 1000).toISOString().split('T')[0],
                            relativeTime: review.relative_time_description,
                            profilePhoto: review.profile_photo_url,
                            url: review.author_url,
                            companyId: effectiveCompanyId,
                        },
                    });
                    savedCount++;
                }
            }

            return {
                message: `Google yorumları çekildi. ${savedCount} yeni yorum eklendi.`,
                hotel_name: hotelName,
                rating: detailsRes.data.result.rating,
                total_reviews: detailsRes.data.result.user_ratings_total,
                fetched_reviews: googleReviews.length,
                new_reviews: savedCount,
            };
        } catch (error) {
            if (error instanceof HttpException) {
                throw error;
            }
            this.logger.error(`Error fetching Google reviews: ${error.message}`);
            throw new HttpException(
                error.message || 'Error fetching reviews',
                HttpStatus.INTERNAL_SERVER_ERROR,
            );
        }
    }
}
