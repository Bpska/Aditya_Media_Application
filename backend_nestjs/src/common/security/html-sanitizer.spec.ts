/// <reference types="jest" />
import { sanitizeLegalHtml } from './html-sanitizer';

describe('sanitizeLegalHtml', () => {
  it('strips script/iframe tags, inline event handlers, and javascript: URIs', () => {
    const dirty =
      '<p onclick="alert(1)">Hello</p><script>steal()</script><iframe src="x"></iframe><a href="javascript:evil()">Click</a>';
    const clean = sanitizeLegalHtml(dirty);

    expect(clean).toContain('<p>Hello</p>');
    expect(clean).not.toContain('<script');
    expect(clean).not.toContain('<iframe');
    expect(clean).not.toContain('onclick');
    expect(clean).not.toContain('javascript:');
  });
});
