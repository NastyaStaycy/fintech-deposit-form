import z from "zod";

export const depositSchema = z
    .object({
        inn: z.string().regex(/^\d{10}$|^\d{12}$/, 'ИНН должен состоять из 10 или 12 цифр'),
        amount: z.number({ error: 'Введите сумму числом' }).min(100_000, 'Минимальная сумма — 100 000 ₽').max(500_000_000, 'Максимальная сумма — 500 000 000 ₽'),
        currency: z.enum(['RUB', 'CNY', 'USD']),
        startDate: z.string().min(1, 'Укажите дату начала'),
        endDate: z.string().min(1, 'укажите дату окончания'),
        autoProlongation: z.boolean(),
        signers: z.array(
            z.object({
                fullName: z.string().min(5, 'Укажите ФИО полностью'),
                position: z.string().min(2, 'Укажите должность')
            })
        )
            .min(1, 'Добавьте хотя бы одного подписанта')
    })
    // data — весь объект формы, а ctx.addIssue(...) позволяет привязать ошибку к конкретному полю через path.
    .superRefine((data, ctx) => {
        // 1. Проверка срока депозита
        const start = new Date(data.startDate);
        const end = new Date(data.endDate);
        const diffDays = (end.getTime() - start.getTime()) / (1000 * 3600 * 24);

        if (!isNaN(diffDays) && diffDays < 7) {
            ctx.addIssue({
                code: 'custom',
                message: 'Минимальный срок депозита - 7 дней',
                path: ['endDate']
            })
        }

        // 2. Проверка лимита для валюты USD
        if (data.currency === 'USD' && data.amount > 1_000_000) {
            ctx.addIssue({
                code: 'custom',
                message: 'Для USD максимальная сумма — 1 000 000',
                path: ['amount']
            })
        }
    });

export type DepositFormValues = z.infer<typeof depositSchema>;