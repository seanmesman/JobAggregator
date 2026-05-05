// backend/tests/services/normalize.test.js
import { describe, test, expect } from '@jest/globals';
import { normalizeOffer, buildEmbeddingText } from '../../src/services/normalize.js';

describe('normalizeOffer', () => {
  test('retourne null pour un input invalide', () => {
    expect(normalizeOffer(null)).toBeNull();
    expect(normalizeOffer(undefined)).toBeNull();
    expect(normalizeOffer({})).toBeNull();
    expect(normalizeOffer({ id: 'abc' })).toBeNull();          // pas de title
    expect(normalizeOffer({ title: 'Dev' })).toBeNull();       // pas d'id
  });

  test('rejette les offres clôturées', () => {
    const closed = {
      id: 'job-1',
      title: 'Dev',
      status: 'JOB_CLOSED',
    };
    expect(normalizeOffer(closed)).toBeNull();
  });

  test('accepte une offre publiée minimale', () => {
    const result = normalizeOffer({
      id: 'job-42',
      title: 'Développeur Back-end',
      status: 'JOB_PUBLISHED',
    });
    expect(result).toEqual({
      external_id:   'job-42',
      title:         'Développeur Back-end',
      company:       null,
      location:      null,
      contract_type: null,
      description:   null,
      salary_min:    null,
      salary_max:    null,
      published_at:  null,
      source:        'welovedevs',
      is_active:     true,
    });
  });

  test('mappe correctement tous les champs d\'une offre complète', () => {
    const raw = {
      id:                 'job-100',
      title:              'Senior Full-Stack',
      status:             'JOB_PUBLISHED',
      contractTypes:      ['permanent', 'fixed-term'],
      descriptionPreview: 'On recrute un dev senior.',
      formattedPlaces:    ['Paris, France'],
      smallCompany:       { companyName: 'ACME Corp' },
      details: {
        salary: { min: 50, max: 70, currency: '€', recurrence: 'year' },
      },
      // 1717498298472 ms × 1000 = 1717498298472000 µs
      publishDate:        1717498298472000,
    };
    const result = normalizeOffer(raw);
    expect(result.external_id).toBe('job-100');
    expect(result.title).toBe('Senior Full-Stack');
    expect(result.company).toBe('ACME Corp');
    expect(result.location).toBe('Paris, France');
    expect(result.contract_type).toBe('permanent');
    expect(result.description).toBe('On recrute un dev senior.');
    expect(result.salary_min).toBe(50);
    expect(result.salary_max).toBe(70);
    expect(result.source).toBe('welovedevs');
    expect(result.is_active).toBe(true);
    // Vérifie la conversion microsecondes → Date JS
    expect(result.published_at).toBeInstanceOf(Date);
    expect(result.published_at.getTime()).toBe(1717498298472);
  });

  test('tronque les champs trop longs', () => {
    const longTitle = 'x'.repeat(300);
    const result = normalizeOffer({
      id: 'job-long',
      title: longTitle,
      status: 'JOB_PUBLISHED',
    });
    expect(result.title.length).toBe(255);
  });

  test('gère salary partiellement défini (min seul, max absent)', () => {
    const result = normalizeOffer({
      id: 'job-partial-salary',
      title: 'Dev',
      status: 'JOB_PUBLISHED',
      details: { salary: { min: 40 } },
    });
    expect(result.salary_min).toBe(40);
    expect(result.salary_max).toBeNull();
  });

  test('renvoie null pour publishDate si non numérique ou absent', () => {
    const result = normalizeOffer({
      id: 'job-no-date',
      title: 'Dev',
      status: 'JOB_PUBLISHED',
    });
    expect(result.published_at).toBeNull();
  });

  test('coerce des id non-string en string', () => {
    const result = normalizeOffer({
      id: 12345,
      title: 'Dev',
      status: 'JOB_PUBLISHED',
    });
    expect(result.external_id).toBe('12345');
  });
});

describe('buildEmbeddingText', () => {
  test('concatène titre, description et compétences', () => {
    const normalized = {
      title:       'Dev React',
      description: 'Mission longue durée',
    };
    const raw = {
      skillsList: [
        { name: 'React',   value: 100 },
        { name: 'Node.js', value: 80 },
      ],
    };
    const text = buildEmbeddingText(normalized, raw);
    expect(text).toContain('Dev React');
    expect(text).toContain('Mission longue durée');
    expect(text).toContain('React');
    expect(text).toContain('Node.js');
  });

  test('fonctionne sans description ni compétences', () => {
    const text = buildEmbeddingText({ title: 'Dev', description: null }, {});
    expect(text).toBe('Dev');
  });

  test('ignore les compétences mal formées', () => {
    const text = buildEmbeddingText(
      { title: 'Dev', description: null },
      { skillsList: [{ name: null }, { value: 100 }, { name: 'Python' }] }
    );
    expect(text).toContain('Python');
    expect(text).not.toContain('null');
  });
});