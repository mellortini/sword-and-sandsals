import { describe, expect, it } from 'vitest';
import {
  ErrorLog, MAX_ERRORS, MAX_IMAGES, buildPayload, errorText, fitWithin, imageFromDataUrl, issueFallbackUrl,
  reportButtonShown, reportProblem,
} from './reportRules';
import type { ReportContext } from './reportRules';

const context: ReportContext = {
  url: 'https://mellortini.github.io/sword-and-sandsals/?view=town', view: 'town', version: 'dev',
  userAgent: 'Test', screen: '1280×720 @1x', language: 'en', errors: [],
};

describe('the Report button (#412)', () => {
  it('is on every game screen but not in developer views or screenshots', () => {
    expect(reportButtonShown(new URLSearchParams(''))).toBe(true);
    expect(reportButtonShown(new URLSearchParams('view=town'))).toBe(true);
    expect(reportButtonShown(new URLSearchParams('view=arena'))).toBe(true);
    for (const view of ['lineup', 'faces', 'strip', 'anim', 'wardrobe']) {
      expect(reportButtonShown(new URLSearchParams(`view=${view}`))).toBe(false);
    }
    expect(reportButtonShown(new URLSearchParams('view=town&shot=x'))).toBe(false);
    expect(reportButtonShown(new URLSearchParams('report=0'))).toBe(false);
  });

  it('scales big screenshots down and leaves small pictures as they are', () => {
    expect(fitWithin(3840, 2160)).toEqual({ width: 1600, height: 900 });
    expect(fitWithin(1080, 2400)).toEqual({ width: 720, height: 1600 });
    expect(fitWithin(800, 600)).toEqual({ width: 800, height: 600 });
  });

  it('wants a few words and no more than the limit', () => {
    expect(reportProblem('  ')).toBe('report.needText');
    expect(reportProblem('ok')).toBe('report.needText');
    expect(reportProblem('The door is stuck')).toBeNull();
    expect(reportProblem('x'.repeat(4001))).toBe('report.tooLong');
  });

  it('sends JPEG and PNG pictures as bare base64', () => {
    expect(imageFromDataUrl('data:image/jpeg;base64,/9j/AA==')).toEqual({ type: 'image/jpeg', data: '/9j/AA==' });
    expect(imageFromDataUrl('data:image/png;base64,iVBORw0KGgo=')).toEqual({ type: 'image/png', data: 'iVBORw0KGgo=' });
    expect(imageFromDataUrl('data:image/svg+xml;base64,PHN2Zz4=')).toBeNull();
  });

  it('keeps the newest console errors, one line each', () => {
    const log = new ErrorLog();
    for (let i = 0; i < MAX_ERRORS + 3; i++) log.add(`error ${i}\n  at somewhere`);
    log.add('   ');
    expect(log.recent()).toHaveLength(MAX_ERRORS);
    expect(log.recent()[0]).toBe('error 3 at somewhere');
    expect(errorText([new TypeError('x is undefined'), { a: 1 }])).toBe('TypeError: x is undefined {"a":1}');
  });

  it('trims the report and sends at most three pictures', () => {
    const picture = { type: 'image/jpeg' as const, data: '/9j/' };
    const payload = buildPayload('idea', '  More hats  ', '  Ada ', Array(MAX_IMAGES + 2).fill(picture), context);
    expect(payload.text).toBe('More hats');
    expect(payload.name).toBe('Ada');
    expect(payload.images).toHaveLength(MAX_IMAGES);
  });

  it('fills GitHub\'s own new-issue page when the relay cannot be reached', () => {
    const url = new URL(issueFallbackUrl(buildPayload('bug', 'Shop door stuck\nTried twice', '', [], context)));
    expect(url.origin + url.pathname).toBe('https://github.com/mellortini/sword-and-sandsals/issues/new');
    expect(url.searchParams.get('title')).toBe('[Bug] Shop door stuck');
    expect(url.searchParams.get('labels')).toBe('player-report,bug');
    expect(url.searchParams.get('body')).toContain('Page: https://mellortini.github.io/sword-and-sandsals/?view=town');
  });
});
