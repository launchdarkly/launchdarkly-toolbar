import { transformCss } from '@vanilla-extract/css/transformCss';
import { describe, expect, it } from 'vitest';

describe('icon button selector compilation', () => {
  it('preserves a hover selector that excludes disabled buttons', () => {
    const css = transformCss({
      localClassNames: ['iconButton'],
      composedClassLists: [],
      cssObjs: [
        {
          type: 'local',
          selector: 'iconButton',
          rule: {
            selectors: {
              '&:hover:not(:disabled)': { color: 'rebeccapurple' },
            },
          },
        },
      ],
    });

    expect(css.join('\n')).toContain('.iconButton:hover:not(:disabled)');
    expect(css.join('\n')).toContain('color: rebeccapurple');
  });
});
