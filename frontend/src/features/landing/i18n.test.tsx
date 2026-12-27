import { act, render, renderHook, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { ReactNode } from 'react';
import { I18nProvider, useLandingI18n } from './i18n';
import { LandingFaq, type FaqItem } from './components/LandingFaq';
import { LandingTestimonials } from './components/LandingTestimonials';

describe('landing translations', () => {
  it('provides Vietnamese translations even outside the provider', () => {
    const { result } = renderHook(() => useLandingI18n());

    expect(result.current.t('common:brand')).toBe('SoftSkill AI');
    expect(result.current.tList('home:testimonials.items')).toHaveLength(5);
    expect(result.current.tList('about.faq.items')).toHaveLength(4);
    expect(result.current.tList('courses:showcase.principles')).toHaveLength(3);
  });

  it('always returns an array for list translations, including missing or scalar keys', () => {
    const { result } = renderHook(() => useLandingI18n());

    expect(result.current.tList('missing:items')).toEqual([]);
    expect(result.current.tList('common:brand')).toEqual([]);
  });

  it('resolves lists when the language changes', () => {
    const wrapper = ({ children }: { children: ReactNode }) => <I18nProvider>{children}</I18nProvider>;
    const { result } = renderHook(() => useLandingI18n(), { wrapper });

    expect(result.current.tList<FaqItem>('about.faq.items')[0].question).toBe('SoftSkill AI là gì?');
    act(() => result.current.setLang('en'));
    expect(result.current.tList<FaqItem>('about.faq.items')[0].question).toBe('What is SoftSkill AI?');
  });

  it('renders testimonials and recovers from an invalid custom FAQ list', () => {
    const invalidItems = 'invalid data' as unknown as FaqItem[];
    render(<><LandingTestimonials /><LandingFaq items={invalidItems} /></>);

    expect(screen.getAllByRole('figure')).toHaveLength(5);
    expect(screen.getByRole('button', { name: /Tôi có cần nền tảng trước khi học không/ })).toBeTruthy();
  });
});
