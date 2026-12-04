const request = require('supertest');
const express = require('express');
const { avatarUploadMiddleware } = require('../src/middlewares/upload');
const errorHandler = require('../src/middlewares/errorHandler');

function makeApp() {
  const app = express();
  app.post('/upload', avatarUploadMiddleware, (req, res) => {
    res.json({ ok: true, mime: req.avatarMime });
  });
  app.use(errorHandler);
  return app;
}

const jpeg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01]);
const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d]);
const webp = Buffer.from('RIFFxxxxWEBP', 'ascii');

describe('avatarUploadMiddleware', () => {
  it('rejects missing file', async () => {
    const res = await request(makeApp()).post('/upload');
    expect(res.status).toBe(400);
    expect(res.body.message).toBe('Image file is required');
  });

  it('rejects unsupported mime', async () => {
    const res = await request(makeApp())
      .post('/upload')
      .attach('avatar', Buffer.from('hello'), { filename: 'a.txt', contentType: 'text/plain' });
    expect(res.status).toBe(400);
  });

  it('accepts valid jpeg', async () => {
    const res = await request(makeApp())
      .post('/upload')
      .attach('avatar', jpeg, { filename: 'a.jpg', contentType: 'image/jpeg' });
    expect(res.status).toBe(200);
    expect(res.body.mime).toBe('image/jpeg');
  });

  it('accepts valid png', async () => {
    const res = await request(makeApp())
      .post('/upload')
      .attach('avatar', png, { filename: 'a.png', contentType: 'image/png' });
    expect(res.status).toBe(200);
    expect(res.body.mime).toBe('image/png');
  });

  it('accepts valid webp', async () => {
    const res = await request(makeApp())
      .post('/upload')
      .attach('avatar', webp, { filename: 'a.webp', contentType: 'image/webp' });
    expect(res.status).toBe(200);
    expect(res.body.mime).toBe('image/webp');
  });

  it('rejects invalid image content', async () => {
    const res = await request(makeApp())
      .post('/upload')
      .attach('avatar', Buffer.from('notanimage123456'), { filename: 'a.jpg', contentType: 'image/jpeg' });
    expect(res.status).toBe(400);
    expect(res.body.message).toBe('Invalid image content');
  });

  it('rejects short buffer', async () => {
    const res = await request(makeApp())
      .post('/upload')
      .attach('avatar', Buffer.from('short'), { filename: 'a.jpg', contentType: 'image/jpeg' });
    expect(res.status).toBe(400);
    expect(res.body.message).toBe('Invalid image content');
  });

  it('accepts jpeg mime with non-jpeg declared but valid png content', async () => {
    const res = await request(makeApp())
      .post('/upload')
      .attach('avatar', png, { filename: 'a.jpg', contentType: 'image/jpeg' });
    expect(res.status).toBe(200);
    expect(res.body.mime).toBe('image/png');
  });

  it('accepts png mime with non-png declared but valid jpeg content', async () => {
    const res = await request(makeApp())
      .post('/upload')
      .attach('avatar', jpeg, { filename: 'a.png', contentType: 'image/png' });
    expect(res.status).toBe(200);
    expect(res.body.mime).toBe('image/jpeg');
  });

  it('accepts webp mime with non-webp declared but valid jpeg content', async () => {
    const res = await request(makeApp())
      .post('/upload')
      .attach('avatar', jpeg, { filename: 'a.webp', contentType: 'image/webp' });
    expect(res.status).toBe(200);
    expect(res.body.mime).toBe('image/jpeg');
  });

  it('rejects file too large', async () => {
    const big = Buffer.alloc(2 * 1024 * 1024 + 10, 0xff);
    // make it look like jpeg header
    big[0]=0xff; big[1]=0xd8; big[2]=0xff;
    const res = await request(makeApp())
      .post('/upload')
      .attach('avatar', big, { filename: 'big.jpg', contentType: 'image/jpeg' });
    expect(res.status).toBe(400);
    expect(res.body.message).toBe('File too large. Maximum size is 2 MB');
  });

  it('rejects unexpected field', async () => {
    const res = await request(makeApp())
      .post('/upload')
      .attach('foo', jpeg, { filename: 'a.jpg', contentType: 'image/jpeg' });
    expect(res.status).toBe(400);
    expect(res.body.message).toBe('Only one image file is allowed');
  });
});