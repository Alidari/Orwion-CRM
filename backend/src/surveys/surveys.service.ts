import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateSurveyDto } from './dto/create-survey.dto';
import { SubmitResponseDto } from './dto/submit-response.dto';
import { TenantHelper } from '../common/utils/tenant-helper';

@Injectable()
export class SurveysService {
    constructor(private prisma: PrismaService) { }

    async create(createSurveyDto: CreateSurveyDto, user: any) {
        const { title, description, isActive, questions } = createSurveyDto;

        return this.prisma.survey.create({
            data: {
                title,
                description,
                isActive: isActive ?? true,
                companyId: user.effectiveCompanyId || user.companyId,
                questions: {
                    create: questions.map((q, index) => ({
                        text: q.text,
                        type: q.type,
                        order: q.order ?? index,
                        options: {
                            create: q.options?.map(o => ({
                                text: o.text
                            })) || []
                        }
                    }))
                }
            },
            include: {
                questions: {
                    include: {
                        options: true
                    }
                }
            }
        });
    }

    async findAll(user: any) {
        const surveys = await this.prisma.survey.findMany({
            where: TenantHelper.applyCompanyFilter({}, user),
            include: {
                _count: {
                    select: {
                        responses: true
                    }
                }
            },
            orderBy: {
                createdAt: 'desc'
            }
        });

        // Group responses to count unique guests/submissions if needed, 
        // but for now simple count is fine.
        return surveys;
    }

    async findAllActive(companyId: string) {
        return this.prisma.survey.findMany({
            where: {
                companyId,
                isActive: true
            },
            include: {
                questions: {
                    orderBy: {
                        order: 'asc'
                    },
                    include: {
                        options: true
                    }
                }
            }
        });
    }

    async findOne(id: string, user: any) {
        const survey = await this.prisma.survey.findFirst({
            where: TenantHelper.applyCompanyFilter({ id }, user),
            include: {
                questions: {
                    orderBy: {
                        order: 'asc'
                    },
                    include: {
                        options: true
                    }
                }
            }
        });

        if (!survey) {
            throw new NotFoundException('Anket bulunamadı');
        }

        return survey;
    }

    async update(id: string, updateSurveyDto: Partial<CreateSurveyDto>, user: any) {
        // Simple update for title/description/isActive
        // For questions, it's more complex. We'll stick to basic update for now.
        return this.prisma.survey.update({
            where: TenantHelper.applyCompanyFilter({ id }, user),
            data: {
                title: updateSurveyDto.title,
                description: updateSurveyDto.description,
                isActive: updateSurveyDto.isActive
            }
        });
    }

    async remove(id: string, user: any) {
        return this.prisma.survey.delete({
            where: TenantHelper.applyCompanyFilter({ id }, user)
        });
    }

    async submitResponse(submitResponseDto: SubmitResponseDto) {
        const { surveyId, guestId, roomNumber, responses } = submitResponseDto;

        const creations = responses.map(r => ({
            surveyId,
            questionId: r.questionId,
            guestId,
            roomNumber,
            rating: r.rating,
            textAnswer: r.textAnswer
        }));

        return this.prisma.surveyResponse.createMany({
            data: creations
        });
    }

    async getStats(id: string, user: any) {
        const survey = await this.findOne(id, user);

        const responses = await this.prisma.surveyResponse.findMany({
            where: { surveyId: id }
        });

        const stats = survey.questions.map(q => {
            const qResponses = responses.filter(r => r.questionId === q.id);

            if (q.type === 'rating') {
                const total = qResponses.length;
                const sum = qResponses.reduce((acc, curr) => acc + (curr.rating || 0), 0);
                const average = total > 0 ? sum / total : 0;

                // Distribution
                const distribution = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
                qResponses.forEach(r => {
                    if (r.rating) distribution[r.rating]++;
                });

                return {
                    questionId: q.id,
                    questionText: q.text,
                    type: q.type,
                    totalCount: total,
                    average,
                    distribution
                };
            }

            if (q.type === 'text') {
                return {
                    questionId: q.id,
                    questionText: q.text,
                    type: q.type,
                    totalCount: qResponses.length,
                    answers: qResponses.map(r => r.textAnswer).filter(Boolean).slice(-10) // last 10
                };
            }

            // Single/Multiple choice
            const optionStats = q.options.map(o => {
                const count = qResponses.filter(r => r.textAnswer === o.text).length;
                return {
                    option: o.text,
                    count
                };
            });

            return {
                questionId: q.id,
                questionText: q.text,
                type: q.type,
                totalCount: qResponses.length,
                options: optionStats
            };
        });

        return {
            surveyTitle: survey.title,
            totalResponses: responses.length / survey.questions.length, // approximation
            stats
        };
    }
}
