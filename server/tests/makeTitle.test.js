const { makeTitle } = require('../src/controllers/conversationController');

describe('makeTitle branches', () => {
  it('falls back for empty text', () => {
    expect(makeTitle('')).toBe('New Chat');
  });
  it('falls back for whitespace', () => {
    expect(makeTitle('   ')).toBe('New Chat');
  });
  it('truncates long text', () => {
    const long = 'a'.repeat(70);
    expect(makeTitle(long)).toBe('a'.repeat(60) + '...');
  });
});