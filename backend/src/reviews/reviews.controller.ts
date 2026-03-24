import { Controller, Get, Post, Body, Put, Param, Query, UseGuards, Request } from '@nestjs/common';
import { ReviewsService } from './reviews.service';
import { CreateReviewDto, UpdateReviewDto } from './dto/review.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { Modules } from '../auth/decorators/modules.decorator';
import { ModulesGuard } from '../auth/guards/modules.guard';

@Controller('guest/reviews')
@UseGuards(JwtAuthGuard, ModulesGuard)
@Modules('guestrelation')
export class ReviewsController {
    constructor(private readonly reviewsService: ReviewsService) { }

    @Get()
    findAll(@Request() req, @Query('platform') platform?: string) {
        return this.reviewsService.findAll(req.user, platform);
    }

    @Post()
    create(@Body() createReviewDto: CreateReviewDto, @Request() req) {
        return this.reviewsService.create(createReviewDto, req.user);
    }

    @Put(':id/response')
    updateResponse(@Param('id') id: string, @Body() dto: UpdateReviewDto, @Request() req) {
        return this.reviewsService.updateResponse(id, dto.response || '', req.user);
    }

    @Get('fetch-google')
    fetchGoogleReviews(@Request() req) {
        return this.reviewsService.fetchGoogleReviews(req.user);
    }
}
