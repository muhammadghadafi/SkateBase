const { createServer } = require('node:http');
const { io: Client } = require('socket.io-client');
const request = require('supertest');
const app = require('../src/app');
const initSocket = require('../src/socket');
const { sequelize } = require('../src/models');
const { hash } = require('../src/utils/bcrypt');
const { signToken } = require('../src/utils/jwt');

let server;
let url;
let userToken;
let categoryId;
const clients = [];

// Helper: connect client baru dan tunggu sampai connect
function connect(auth = {}) {
  const client = Client(url, { auth, transports: ['websocket'], forceNew: true });
  clients.push(client);
  return new Promise((resolve) => client.on('connect', () => resolve(client)));
}

// Helper: tunggu 1 event dari client
function waitFor(client, event) {
  return new Promise((resolve) => client.once(event, resolve));
}

beforeAll(async () => {
  await sequelize.sync({ force: true });

  const user = await sequelize.models.User.create({
    email: 'socket@example.com',
    username: 'socketuser',
    displayName: 'Socket User',
    password: hash('password123'),
    role: 'user',
    skillLevel: 'beginner'
  });
  userToken = signToken({ id: user.id, email: user.email, role: user.role });

  const category = await sequelize.models.Category.create({ name: 'street', description: 'Street skating' });
  categoryId = category.id;

  server = createServer(app);
  app.set('io', initSocket(server, ['http://localhost:5173']));
  await new Promise((resolve) => server.listen(0, resolve));
  url = `http://localhost:${server.address().port}`;
});

afterEach(() => {
  clients.splice(0).forEach((client) => client.disconnect());
});

afterAll(async () => {
  app.get('io').close();
  await new Promise((resolve) => server.close(resolve));
});

describe('Socket.IO', () => {
  it('sends the online count and chat history on connect', async () => {
    const client = Client(url, { transports: ['websocket'], forceNew: true });
    clients.push(client);

    const [count, history] = await Promise.all([waitFor(client, 'online:update'), waitFor(client, 'message:history')]);

    expect(count).toBeGreaterThanOrEqual(1);
    expect(Array.isArray(history)).toBe(true);
  });

  it('sends the history again on message:load', async () => {
    const client = await connect();
    const history = waitFor(client, 'message:history');

    client.emit('message:load');

    expect(Array.isArray(await history)).toBe(true);
  });

  it('broadcasts a chat message from a signed-in user', async () => {
    const sender = await connect({ token: userToken });
    const listener = await connect();

    const received = waitFor(listener, 'message:update');
    sender.emit('message:new', '  Kickflip session at GBK?  ');
    const message = await received;

    expect(message.message).toBe('Kickflip session at GBK?');
    expect(message.from.username).toBe('socketuser');
    expect(message.from.displayName).toBe('Socket User');
  });

  it('ignores messages from guests, empty messages and invalid tokens', async () => {
    const guest = await connect();
    const invalid = await connect({ token: 'not-a-jwt' });
    const sender = await connect({ token: userToken });

    const updates = [];
    guest.on('message:update', (message) => updates.push(message));

    guest.emit('message:new', 'hello from a guest');
    invalid.emit('message:new', 'hello with a bad token');
    sender.emit('message:new', '   ');
    sender.emit('message:new', undefined);

    await new Promise((resolve) => setTimeout(resolve, 300));
    expect(updates).toHaveLength(0);
  });

  it('ignores tokens for users that no longer exist', async () => {
    const ghostToken = signToken({ id: 99999, email: 'ghost@example.com', role: 'user' });
    const ghost = await connect({ token: ghostToken });
    const listener = await connect();

    const updates = [];
    listener.on('message:update', (message) => updates.push(message));
    ghost.emit('message:new', 'boo');

    await new Promise((resolve) => setTimeout(resolve, 300));
    expect(updates).toHaveLength(0);
  });

  it('keeps only the latest 50 messages in history', async () => {
    const sender = await connect({ token: userToken });

    for (let i = 0; i < 55; i++) {
      sender.emit('message:new', `message ${i}`);
    }
    await new Promise((resolve) => setTimeout(resolve, 500));

    const late = Client(url, { transports: ['websocket'], forceNew: true });
    clients.push(late);
    const history = await waitFor(late, 'message:history');

    expect(history).toHaveLength(50);
    expect(history[history.length - 1].message).toBe('message 54');
  });

  it('emits spot:created when a spot is created', async () => {
    const listener = await connect();
    const created = waitFor(listener, 'spot:created');

    const response = await request(app)
      .post('/api/spots')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ name: 'Realtime Plaza', address: 'Jakarta', latitude: -6.2, longitude: 106.8, categoryId });

    expect(response.status).toBe(201);
    const event = await created;
    expect(event).toMatchObject({ id: response.body.spot.id, name: 'Realtime Plaza' });
  });
});
