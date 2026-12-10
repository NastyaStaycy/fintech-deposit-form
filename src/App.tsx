import { Controller, useForm, Control, useWatch, useFieldArray } from 'react-hook-form'
import { DepositFormValues, depositSchema } from './schema'
import { zodResolver } from '@hookform/resolvers/zod'

const CURRENCIES = ['RUB', 'CNY', 'USD'] as const;

const DEPOSIT_RATES: Record<(typeof CURRENCIES)[number], number> = {
  RUB: 0.18,
  CNY: 0.06,
  USD: 0.02,
};

// Изолированный компонент расчёта: ререндерится ТОЛЬКО при изменении указанных полей
function ProfitPreview({ control }: { control: Control<DepositFormValues> }) {

  const [amount, startDate, endDate, currency] = useWatch({
    control,
    name: ['amount', 'startDate', 'endDate', 'currency']
  });

  const start = new Date(startDate);
  const end = new Date(endDate);

  const days = Math.max(
    0,
    Math.round((end.getTime() - start.getTime()) / (1000 * 3600 * 24))
  );

  const rate = currency === 'RUB' ? DEPOSIT_RATES.RUB : currency === 'CNY' ? DEPOSIT_RATES.CNY : DEPOSIT_RATES.USD;
  const profit =
    amount && days >= 7 ? ((amount * rate * days) / 365).toFixed(2) : '0.00';

  return (
    <div className='mb-6 rounded-xl bg-gradient-to-r from-slate-900 to-slate-800 p-5 text-white shadow-md'>
      <div className="flex items-center justify-between text-xs uppercase tracking-wider text-slate-400">
        <span>Предварительный расчёт</span>
        <span className="rounded-full bg-emerald-500/20 px-2.5 py-0.5 font-semibold text-emerald-300">
          {(rate * 100).toFixed(0)}% годовых
        </span>
      </div>
      {days >= 7 ? <div className="mt-3 flex items-baseline justify-between">
        <div>
          <p className="text-xs text-slate-400">Ожидаемый доход</p>
          <p className="text-2xl font-bold tracking-tight text-emerald-400">
            +{Number(profit).toLocaleString('ru-RU')} {currency}
          </p>
        </div>
        <div className="text-right">
          <p className="text-xs text-slate-400">Срок размещения</p>
          <p className="text-lg font-semibold text-slate-100">{days} дн.</p>
        </div>
      </div> :
        <div className="mt-3 text-xs font-medium text-rose-400 text-center">
          Для расчета ожидаемого дохода введите дату начала и дату окончания.<br />
          Срок размещения депозита не менее 7 дней
        </div>}
    </div>
  )
}


function App() {
  const {
    register,
    control,
    handleSubmit,
    formState: { errors, isSubmitting }
  } = useForm<DepositFormValues>({
    resolver: zodResolver(depositSchema),
    mode: 'onBlur',
    defaultValues: {
      currency: 'RUB',
      autoProlongation: false,
      signers: [{ fullName: '', position: 'Генеральный директор' }]
    }
  });

  // Управление массивом подписантов
  const { fields, append, remove } = useFieldArray({
    control,
    name: 'signers'
  })

  const onSubmit = async (data: DepositFormValues) => {
    // Имитация асинхронного запроса на BFF (кнопка в этот момент заблокирована через isSubmitting)
    await new Promise((resolve) => setTimeout(resolve, 1000))
    console.log('Итоговый JSON для BFF:', data);
    alert('Заявка отправлена! Проверьте консоль.');
  }

  // Базовый класс для инпутов, чтобы не дублировать длинные строки
  const inputClass =
    'mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 shadow-sm transition focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20';

  return (
    <div className="min-h-screen bg-slate-100 px-4 py-10 text-slate-800">
      <div className="mx-auto max-w-xl rounded-2xl bg-white p-6 shadow-lg sm:p-8">
        <div className="mb-6 border-b border-slate-100 pb-4 text-center">
          <h1 className="text-xl font-bold text-slate-900 sm:text-2xl">
            Размещение депозита
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Заявка для юридических лиц и ИП
          </p>
        </div>

        <ProfitPreview control={control} />

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">

          {/* ИНН */}
          <div>
            <label className="block text-sm font-medium text-slate-700">ИНН организации (10 или 12 цифр)</label>
            <input placeholder="Например, 7707083893" {...register('inn')} className={`${inputClass} ${errors.inn ? 'border-red-500 focus:border-red-500 focus:ring-red-500/20' : ''}`} />
            {errors.inn && <p className="mt-1 text-xs font-medium text-red-600">{errors.inn.message}</p>}
          </div>

          {/* Переключатель валюты */}
          <div>
            <label className="block text-sm font-medium text-slate-700">Валюта депозита</label>
            <Controller
              name='currency'
              control={control}
              render={({ field }) => (
                <div className="mt-1.5 grid grid-cols-3 gap-2 rounded-xl bg-slate-100 p-1">
                  {CURRENCIES.map((curr) => {
                    const isActive = field.value === curr;

                    return (
                      <button type='button' key={curr} onClick={() => field.onChange(curr)}
                        className={`rounded-lg py-2 text-sm font-semibold transition ${isActive
                          ? 'bg-white text-blue-600 shadow-sm'
                          : 'text-slate-600 hover:text-slate-900'
                          }`}>
                        {curr}
                      </button>
                    )
                  })}
                </div>
              )}

            />
          </div>

          {/* Сумма */}
          <div>
            <label className="block text-sm font-medium text-slate-700">Сумма депозита</label>
            <input placeholder="От 100 000" type='number' {...register('amount', { valueAsNumber: true })}
              className={`${inputClass} ${errors.amount ? 'border-red-500 focus:border-red-500 focus:ring-red-500/20' : ''}`}
            />
            {errors.amount && <p className="mt-1 text-xs font-medium text-red-600">{errors.amount.message}</p>}
          </div>

          {/* Даты начала и окончания */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-medium text-slate-700">
                Дата начала
              </label>
              <input type='date' {...register('startDate')} className={`${inputClass} ${errors.startDate ? 'border-red-500' : ''}`}
              />
              {errors.startDate && <p className="mt-1 text-xs font-medium text-red-600">{errors.startDate.message}</p>}
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700">
                Дата окончания
              </label>
              <input type='date' {...register('endDate')} className={`${inputClass} ${errors.endDate ? 'border-red-500' : ''}`} />
              {errors.endDate && <p className="mt-1 text-xs font-medium text-red-600">{errors.endDate.message}</p>}
            </div>
          </div>

          {/* Чекбокс */}
          <div>
            <label className="flex cursor-pointer items-center gap-3 rounded-lg border border-slate-200 p-3 transition hover:bg-slate-50">
              <input type='checkbox' {...register('autoProlongation')} className="h-4 w-4 shrink-0 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
              />
              <span className="text-sm font-medium text-slate-700 text-left">
                Автоматическая пролонгация по истечении срока
              </span>
            </label>
          </div>

          {/* Динамический список подписантов */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
            <div className="mb-3 flex items-center justify-between">
              <span className="text-sm font-semibold text-slate-800">
                Уполномоченные лица (подписанты)
              </span>
              <button
                type="button"
                onClick={() => append({ fullName: '', position: '' })}
                className="rounded-lg bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-600 transition hover:bg-blue-100"
              >
                + Добавить
              </button>
            </div>

            <div className="space-y-3">
              {fields.map((el, index) => (
                <div key={el.id} className="rounded-lg border border-slate-200 bg-white p-3 shadow-sm">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-xs font-medium text-slate-400">
                      Подписант №{index + 1}
                    </span>
                    {fields.length > 1 && (
                      <button
                        type="button"
                        onClick={() => remove(index)}
                        className="text-xs font-medium text-red-500 hover:text-red-700"
                      >
                        Удалить
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    <div>
                      <input
                        placeholder="ФИО полностью"
                        {...register(`signers.${index}.fullName`)}
                        className={inputClass}
                      />
                      {errors.signers?.[index]?.fullName && (
                        <p className="mt-1 text-xs text-red-600">
                          {errors.signers[index]?.fullName?.message}
                        </p>
                      )}
                    </div>

                    <div>
                      <input
                        placeholder="Должность"
                        {...register(`signers.${index}.position`)}
                        className={inputClass}
                      />
                      {errors.signers?.[index]?.position && (
                        <p className="mt-1 text-xs text-red-600">
                          {errors.signers[index]?.position?.message}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-6 border-t border-slate-100 pt-4 text-center">
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full rounded-xl bg-blue-600 px-6 py-3 text-base font-semibold text-white shadow-sm transition hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-600/30 disabled:cursor-not-allowed disabled:bg-slate-400"
            >
              {isSubmitting ? 'Отправка на BFF...' : 'Оформить депозит'}
            </button>
          </div>

        </form>
      </div>
    </div>
  )
}

export default App
