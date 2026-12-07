import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useLandingI18n } from '../i18n';

type ContactFormData = {
  fullName: string;
  email: string;
  company: string;
  phone: string;
  message?: string;
};

export function LandingContactForm() {
  const { t } = useLandingI18n();
  const [status, setStatus] = useState<'idle' | 'success' | 'error'>('idle');

  const schema = z.object({
    fullName: z.string().min(2, t('home:contact.validation.fullNameRequired')),
    email: z.string().email({ message: t('home:contact.validation.emailInvalid') }),
    company: z.string().min(1, t('home:contact.validation.companyRequired')),
    phone: z.string().min(1, t('home:contact.validation.phoneRequired')),
    message: z.string().optional(),
  });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ContactFormData>({ resolver: zodResolver(schema) });

  const onSubmit = async (_values: ContactFormData) => {
    setStatus('idle');
    try {
      // Simulate successful contact submission
      await new Promise((r) => setTimeout(r, 600));
      setStatus('success');
      reset();
    } catch {
      setStatus('error');
    }
  };

  const fields: {
    name: keyof Omit<ContactFormData, 'message'>;
    label: string;
    placeholder: string;
    type?: string;
  }[] = [
    {
      name: 'fullName',
      label: t('home:contact.fullName'),
      placeholder: t('home:contact.fullNamePlaceholder'),
    },
    {
      name: 'email',
      label: t('home:contact.email'),
      placeholder: t('home:contact.emailPlaceholder'),
      type: 'email',
    },
    {
      name: 'company',
      label: t('home:contact.company'),
      placeholder: t('home:contact.companyPlaceholder'),
    },
    {
      name: 'phone',
      label: t('home:contact.phone'),
      placeholder: t('home:contact.phonePlaceholder'),
    },
  ];

  const CORNER = 'absolute hidden h-4 w-4 sm:block lg:h-[30px] lg:w-[30px]';
  const LEFT = 'left-6 sm:left-10 lg:left-20';
  const RIGHT = 'right-6 sm:right-10 lg:right-20';

  return (
    <section id="contact" className="relative overflow-hidden bg-white">
      {/* CONTACT wordmark */}
      <span
        aria-hidden
        className="font-display block bg-gradient-to-b from-[#0756c9] to-[#0cb5b2] bg-clip-text text-center text-[20.1vw] leading-[0.8] font-medium tracking-tighter text-transparent uppercase select-none"
      >
        {t('home:contact.watermark')}
      </span>

      <div className="relative z-10 -mt-[7.3vw] bg-[#0cb5b2] px-6 pt-14 pb-14 sm:pt-16 sm:pb-16 lg:pt-20 lg:pb-20">
        {/* decorative corner squares */}
        <span aria-hidden className={`${CORNER} ${LEFT} bg-brand-blue top-8 lg:top-[50px]`} />
        <span aria-hidden className={`${CORNER} ${RIGHT} bg-brand-blue-2 top-8 lg:top-[50px]`} />
        <span aria-hidden className={`${CORNER} ${LEFT} top-1/2 -translate-y-1/2 bg-white`} />
        <span aria-hidden className={`${CORNER} ${RIGHT} top-1/2 -translate-y-1/2 bg-white`} />
        <span aria-hidden className={`${CORNER} ${LEFT} bg-brand-blue-2 bottom-8 lg:bottom-[50px]`} />
        <span aria-hidden className={`${CORNER} ${RIGHT} bg-brand-blue bottom-8 lg:bottom-[50px]`} />

        <form
          onSubmit={handleSubmit(onSubmit)}
          noValidate
          className="relative mx-auto grid max-w-[760px] gap-x-6 gap-y-5 sm:grid-cols-2 sm:gap-x-12 lg:gap-x-20 lg:gap-y-8"
        >
          {fields.map((f) => (
            <label key={f.name} className="flex flex-col gap-2">
              <span className="text-white text-sm font-semibold sm:text-base lg:text-lg">
                {f.label} (*)
              </span>
              <input
                {...register(f.name)}
                type={f.type ?? 'text'}
                placeholder={f.placeholder}
                className="min-h-[44px] border-white/70 placeholder-white/70 border-b bg-transparent pb-2 text-base text-white focus:border-white focus:outline-none sm:text-sm"
              />
              {errors[f.name] && (
                <span className="text-xs font-medium text-red-200">{errors[f.name]?.message}</span>
              )}
            </label>
          ))}
          <label className="flex flex-col gap-2 sm:col-span-2">
            <span className="text-white text-sm font-semibold sm:text-base lg:text-lg">
              {t('home:contact.message')}
            </span>
            <input
              {...register('message')}
              placeholder={t('home:contact.messagePlaceholder')}
              className="min-h-[44px] border-white/70 placeholder-white/70 border-b bg-transparent pb-2 text-base text-white focus:border-white focus:outline-none sm:text-sm"
            />
          </label>

          {status === 'success' && (
            <p className="text-sm font-medium text-green-200 sm:col-span-2">
              {t('home:contact.success')}
            </p>
          )}
          {status === 'error' && (
            <p className="text-sm font-medium text-red-200 sm:col-span-2">
              {t('home:contact.error')}
            </p>
          )}

          <div className="sm:col-span-2 sm:text-end">
            <button
              type="submit"
              disabled={isSubmitting}
              className="border-white text-white inline-flex min-h-[48px] items-center border-b pb-1 text-sm font-semibold transition-colors hover-fine:hover:border-white disabled:opacity-60 sm:text-base lg:text-lg"
            >
              {isSubmitting ? t('home:contact.sending') : t('home:contact.send')}
            </button>
          </div>
        </form>
      </div>
    </section>
  );
}
