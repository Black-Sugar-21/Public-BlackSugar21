import { TestBed } from '@angular/core/testing';
import { DOCUMENT } from '@angular/common';
import { SeoService } from './seo.service';
import { STORE_ANDROID_FALLBACK, STORE_IOS_FALLBACK } from '../store-fallbacks';

describe('SeoService — direcciones con barra final (sin 301)', () => {
  const canonical = () => TestBed.inject(DOCUMENT).querySelector('link[rel="canonical"]')!.getAttribute('href');
  const ogUrl = () => TestBed.inject(DOCUMENT).querySelector('meta[property="og:url"]')!.getAttribute('content');

  it('canonical y og:url terminan en barra, venga la ruta con o sin ella', () => {
    const seo = TestBed.inject(SeoService);
    for (const url of ['/features', '/features/']) {
      seo.update({ title: 't', description: 'd', url });
      expect(canonical()).toBe('https://www.blacksugar21.com/features/');
      expect(ogUrl()).toBe('https://www.blacksugar21.com/features/');
    }
    seo.update({ title: 't', description: 'd' });
    expect(canonical()).toBe('https://www.blacksugar21.com/');
  });
});

describe('enlaces de respaldo de la app', () => {
  it('no apuntan a las fichas de tienda que no existen', () => {
    expect(STORE_IOS_FALLBACK).toMatch(/^https:\/\/testflight\.apple\.com\/join\//);
    expect(STORE_ANDROID_FALLBACK).toBe('https://www.blacksugar21.com/android/');
  });
});
