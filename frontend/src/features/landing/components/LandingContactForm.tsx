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

  const CORNER = 'pointer-events-none absolute hidden size-4 sm:block lg:size-[30px]';
  const LEFT = 'left-6 sm:left-10 lg:left-16 xl:left-20';
  const RIGHT = 'right-6 sm:right-10 lg:right-16 xl:right-20';

  return (
    <section id="contact" className="relative overflow-hidden bg-white">
      <h2
        aria-label={t('common:footer.contact')}
        className="contact-wordmark font-display"
      >
        <span aria-hidden="true">CONTACT</span>
      </h2>

      <div className="contact-panel relative z-10 bg-aqua-400 px-6 py-12 sm:px-12 sm:py-16 lg:py-20">
        {/* decorative corner squares */}
        <span aria-hidden className={`${CORNER} ${LEFT} bg-[#0048BC] top-8 lg:top-[50px]`} />
        <span aria-hidden className={`${CORNER} ${RIGHT} bg-[#0048BC] top-8 lg:top-[50px]`} />
        <span aria-hidden className={`${CORNER} ${LEFT} top-1/2 -translate-y-1/2 bg-white`} />
        <span aria-hidden className={`${CORNER} ${RIGHT} top-1/2 -translate-y-1/2 bg-white`} />
        <span aria-hidden className={`${CORNER} ${LEFT} bg-[#0048BC] bottom-8 lg:bottom-[50px]`} />
        <span aria-hidden className={`${CORNER} ${RIGHT} bg-[#0048BC] bottom-8 lg:bottom-[50px]`} />

        <form
          onSubmit={handleSubmit(onSubmit)}
          noValidate
          className="relative mx-auto grid max-w-[760px] gap-x-6 gap-y-6 sm:grid-cols-2 sm:gap-x-12 lg:gap-x-20 lg:gap-y-8"
        >
          {fields.map((f) => (
            <label key={f.name} className="flex min-w-0 flex-col gap-2">
              <span className="text-white text-sm font-semibold sm:text-base lg:text-lg">
                {f.label} (*)
              </span>
              <input
                {...register(f.name)}
                aria-invalid={Boolean(errors[f.name])}
                aria-describedby={errors[f.name] ? `contact-${f.name}-error` : undefined}
                type={f.type ?? 'text'}
                placeholder={f.placeholder}
                className="min-h-[44px] w-full border-white/70 placeholder:text-white/75 border-b bg-transparent px-0 pb-2 text-base text-white focus:border-white focus:outline-none focus-visible:ring-2 focus-visible:ring-white/80 focus-visible:ring-offset-2 focus-visible:ring-offset-aqua-400 sm:text-sm"
              />
              {errors[f.name] && (
                <span id={`contact-${f.name}-error`} role="alert" className="text-sm font-semibold text-red-950">{errors[f.name]?.message}</span>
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
              className="min-h-[44px] w-full border-white/70 placeholder:text-white/75 border-b bg-transparent px-0 pb-2 text-base text-white focus:border-white focus:outline-none focus-visible:ring-2 focus-visible:ring-white/80 focus-visible:ring-offset-2 focus-visible:ring-offset-aqua-400 sm:text-sm"
            />
          </label>

          {status === 'success' && (
            <p role="status" className="text-sm font-medium text-brand-950 sm:col-span-2">
              {t('home:contact.success')}
            </p>
          )}
          {status === 'error' && (
            <p role="alert" className="text-sm font-medium text-red-900 sm:col-span-2">
              {t('home:contact.error')}
            </p>
          )}

          <div className="flex justify-end sm:col-span-2">
            <button
              type="submit"
              disabled={isSubmitting}
              className="border-white/75 text-white inline-flex min-h-[48px] items-center border-b pb-1 text-sm font-semibold transition-colors hover-fine:hover:border-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white disabled:opacity-60 sm:text-base lg:text-lg"
            >
              {isSubmitting ? t('home:contact.sending') : t('home:contact.send')}
            </button>
          </div>
        </form>
      </div>
    </section>
  );
}
