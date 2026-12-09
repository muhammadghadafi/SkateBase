# Blueprint Fullstack Phase 2: Express + React + Zustand + Context + Socket.IO

Dokumen ini acuan untuk membuat project baru dengan pola yang sama seperti SkateBase dan materi mentor Phase 2. Isinya urutan kerja, struktur folder, dan potongan kode yang tinggal disalin lalu diganti nama domainnya (misalnya `spot` menjadi `product`).

Contoh nyata semua pola ada di repo ini. Setiap bagian menunjuk file SkateBase yang bisa dibuka.

---

## 1. Urutan kerja (flow)

1. **Rancang data**: tabel, relasi, dan endpoint apa saja (tulis dulu di `server/README.md`).
2. **Server**: init Express, Sequelize (model, migration, seeder), lalu routes → controllers → middlewares (auth, authorization, errorHandler).
3. **Test server**: Jest + Supertest. Target coverage ≥ 90%.
4. **Client**: Vite + React. Mulai dari `constants/baseUrl.js` dan `helpers/api.js`, lalu `stores/` (Zustand), `views/BaseLayout.jsx` + router, dan views satu per satu.
5. **Realtime** (kalau perlu): server `socket/index.js`, client `socket/socket.js` + `contexts/SocketProvider.jsx`.
6. **Deploy**: database (Supabase), API (EC2 + nginx + pm2), client (Vercel).

---

## 2. Struktur folder

```
project/
├── server/
│   ├── .env / .env.example
│   ├── .sequelizerc            arahkan sequelize-cli ke src/
│   ├── src/
│   │   ├── app.js              express app: cors, json, routes, errorHandler (tanpa listen)
│   │   ├── server.js           createServer(app) + Socket.IO + listen
│   │   ├── config/             config.json (dev/test), database.js, API keys
│   │   ├── models/ migrations/ seeders/
│   │   ├── routes/             index.js + satu file per resource
│   │   ├── controllers/        class XController { static async list(req,res,next) }
│   │   ├── middlewares/        authentication, authorization, validation, errorHandler, upload
│   │   ├── services/           panggilan API pihak ketiga (Gemini, YouTube)
│   │   ├── socket/index.js     initSocket(server, origins)
│   │   └── utils/              bcrypt, jwt, helpers
│   └── tests/                  *.test.js (supertest + socket.io-client)
│
└── client/
    └── src/
        ├── main.jsx            render <App/> dibungkus Provider (context)
        ├── App.jsx             semua <Route>, BaseLayout, navguard
        ├── constants/          baseUrl.js
        ├── helpers/            api.js (axios instance), helper kecil, toast
        ├── stores/             useAuth.js, useX.js (Zustand)
        ├── contexts/           initialContext.js, XProvider.jsx
        ├── socket/             socket.js
        ├── components/         komponen kecil yang dipakai ulang (Button, Card, Form)
        └── views/              satu file per halaman + BaseLayout.jsx
```

Aturan penamaan:

- **Komponen dan view**: `PascalCase.jsx`, `export default function NamaKomponen()`.
- **Store**: `stores/useNama.js`, `export default useNama`.
- **Context**: `xContext` (camelCase) di `initialContext.js`; provider-nya `XProvider.jsx`.
- **Handler event**: `handleX` (`handleSubmit`, `handleDelete`, `handleSpotCreated`).
- **Fungsi ambil data**: `fetchX` (`fetchSpot`, `fetchActivities`).
- **Event socket**: `domain:aksi` (`message:new`, `message:update`, `online:update`, `spot:created`).
- **Action Zustand (devtools)**: `"domain/aksi"` (`"spots/fetchPending"`, `"auth/logout"`).

---

## 3. Server (Express)

### 3.1 `app.js` dan `server.js` dipisah

`app.js` hanya menyusun Express dan mengekspor `app`, supaya Supertest bisa memakainya tanpa membuka port. `server.js` yang menyalakan HTTP server dan Socket.IO.

```js
// server.js
const { createServer } = require('node:http');
const app = require('./app');
const initSocket = require('./socket');

const server = createServer(app);
const io = initSocket(server, app.get('allowedOrigins'));
app.set('io', io); // controller bisa emit: req.app.get('io')

server.listen(process.env.PORT || 3000);
```

Contoh: [server/src/app.js](../server/src/app.js), [server/src/server.js](../server/src/server.js).

### 3.2 Routes → Controller

```js
// routes/productRoutes.js
router.use(authentication);
router.get('/', ProductController.list);
router.post('/', validateProduct, ProductController.create);
router.put('/:id', authorization('product'), ProductController.update);
router.delete('/:id', authorization('product'), ProductController.delete);
```

```js
// controllers/productController.js
class ProductController {
  static async create(req, res, next) {
    try {
      const product = await Product.create({ ...req.body, userId: req.loginInfo.userId });
      res.status(201).json({ product });
    } catch (err) {
      next(err); // semua error dilempar ke errorHandler
    }
  }
}
```

### 3.3 Error: lempar objek `{ name, message }`

```js
throw { name: 'NotFound', message: 'Product not found' };
```

`errorHandler` memetakan `name` ke status HTTP (BadRequest 400, Unauthorized 401, Forbidden 403, NotFound 404) dan mengubah error validasi Sequelize menjadi 400. Lihat [server/src/middlewares/errorHandler.js](../server/src/middlewares/errorHandler.js).

### 3.4 Auth

- `authentication`: baca `Authorization: Bearer <token>`, `verifyToken`, cari user, lalu isi `req.loginInfo = { userId, email, role }`.
- `authorization('resource')`: cek pemilik data (atau admin). Kalau bukan pemilik, kembalikan **404**, bukan 403, supaya id milik orang lain tidak bocor.

Lihat [server/src/middlewares/authentication.js](../server/src/middlewares/authentication.js) dan [server/src/middlewares/authorization.js](../server/src/middlewares/authorization.js).

### 3.5 Socket.IO di server

```js
// socket/index.js
const { Server } = require('socket.io');

function initSocket(server, allowedOrigins) {
  const io = new Server(server, { cors: { origin: allowedOrigins } });

  io.on('connection', async (socket) => {
    // client kirim token lewat socket.auth -> dibaca di handshake
    socket.data.user = await findSocketUser(socket.handshake.auth.token);

    io.emit('online:update', io.engine.clientsCount);   // ke semua client
    socket.emit('message:history', messages);            // ke client ini saja

    socket.on('message:new', (text) => {
      if (!socket.data.user) return;                     // tamu tidak boleh kirim
      const newMessage = { id: ..., from: ..., message: text, createdAt: ... };
      messages.push(newMessage);
      io.emit('message:update', newMessage);
    });

    socket.on('disconnect', () => {
      io.emit('online:update', io.engine.clientsCount);
    });
  });

  return io;
}
```

Cara mengirim event:

| Kode | Penerima |
|---|---|
| `io.emit(...)` | semua client |
| `socket.emit(...)` | client itu saja |
| `socket.broadcast.emit(...)` | semua client kecuali pengirim |

Emit dari controller (misalnya setelah data baru dibuat):

```js
req.app.get('io')?.emit('spot:created', { id: spot.id, name: spot.name, createdBy: spot.createdBy });
```

Lihat [server/src/socket/index.js](../server/src/socket/index.js) dan test-nya di [server/tests/socket.test.js](../server/tests/socket.test.js).

### 3.6 Test

- `supertest(app)` untuk REST.
- Untuk socket: `createServer(app)` → `initSocket` → `listen(0)` (port acak), lalu konek dengan `socket.io-client` memakai `transports: ['websocket']`. Tutup client dan server di `afterAll`.
- `npm test` menjalankan `jest --coverage`. Threshold diatur di `jest.config.js`.

---

## 4. Client (React)

### 4.1 Base URL dan axios

```js
// constants/baseUrl.js
const baseUrl = import.meta.env.VITE_API_BASE || "/api"
export const socketUrl = import.meta.env.VITE_SOCKET_URL || undefined
export default baseUrl
```

```js
// helpers/api.js
const api = axios.create({ baseURL: baseUrl })
api.interceptors.request.use((config) => {
  const { token } = useAuth.getState()
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})
export default api
```

Di development, `vite.config.js` mem-proxy `/api`, `/uploads`, dan `/socket.io` (dengan `ws: true`) ke `localhost:3000`, jadi tidak perlu CORS saat lokal.

### 4.2 Router, BaseLayout, navguard

```jsx
// App.jsx
<BrowserRouter>
  <Routes>
    <Route path="/login" element={<Login />} />
    <Route element={<BaseLayout />}>          {/* Navbar + <Outlet /> + Footer */}
      <Route path="/" element={<Home />} />
      {/* navguard: harus login */}
      <Route element={<ProtectedRoute />}>
        <Route path="/favorites" element={<Favorites />} />
      </Route>
      <Route path="*" element={<NotFound />} />
    </Route>
  </Routes>
</BrowserRouter>
```

`ProtectedRoute` mengembalikan `<Navigate to="/login" />` kalau belum login, dan `<Outlet />` kalau sudah. Lihat [client/src/App.jsx](../client/src/App.jsx), [client/src/views/BaseLayout.jsx](../client/src/views/BaseLayout.jsx), [client/src/components/ProtectedRoute.jsx](../client/src/components/ProtectedRoute.jsx).

### 4.3 Pola fetch di view (state lokal)

Untuk data yang hanya dipakai satu halaman:

```jsx
export default function ProductDetail() {
  const { id } = useParams()
  const [product, setProduct] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")

  async function fetchProduct() {
    try {
      setLoading(true)
      setError("")
      const { data } = await api.get(`/products/${id}`)
      setProduct(data.product)
    } catch (error) {
      setError(errorMessage(error))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchProduct()
  }, [id])

  async function handleDelete() { /* ... */ }
  // ...
}
```

Lihat misalnya [client/src/views/SpotDetail.jsx](../client/src/views/SpotDetail.jsx) dan [client/src/views/Activities.jsx](../client/src/views/Activities.jsx).

> **Catatan ESLint.** Template Vite terbaru memasang aturan `react-hooks/set-state-in-effect`, yang menandai pola di atas sebagai error. Pola ini memang pola yang diajarkan, jadi aturan itu dimatikan di [client/eslint.config.js](../client/eslint.config.js):
>
> ```js
> rules: { "react-hooks/set-state-in-effect": "off" }
> ```

### 4.4 Zustand (state global)

Pakai store untuk state yang dibutuhkan banyak halaman: user login, favorit, list yang difilter.

```js
// stores/useProducts.js
import { create } from 'zustand'
import { devtools } from 'zustand/middleware'

const useProducts = create(
  devtools((set, get) => ({
    products: [],
    loading: false,
    error: "",

    fetchProducts: async (params) => {
      set({ loading: true, error: "" }, false, "products/fetchPending")
      try {
        const { data } = await api.get("/products", { params })
        set({ products: data.products, loading: false }, false, "products/fetchSuccess")
      } catch (error) {
        set({ loading: false, error: errorMessage(error) }, false, "products/fetchFailed")
      }
    },
  }), { name: "products" })
)

export default useProducts
```

Pemakaian di komponen (ambil satu per satu supaya re-render seperlunya):

```js
const products = useProducts((state) => state.products)
const fetchProducts = useProducts((state) => state.fetchProducts)
```

Kalau state-nya bersarang, pakai **immer** supaya bisa "memutasi" draft:

```js
import { immer } from 'zustand/middleware/immer'

create(devtools(immer((set) => ({
  cart: [],
  addItem: (item) => set((state) => { state.cart.push(item) }, false, "cart/addItem"),
}))))
```

Contoh di repo:

| File | Isi |
|---|---|
| [stores/useAuth.js](../client/src/stores/useAuth.js) | token dan user, disimpan di localStorage |
| [stores/useSpots.js](../client/src/stores/useSpots.js) | pola pending/success/failed |
| [stores/useFavorites.js](../client/src/stores/useFavorites.js) | devtools + immer, dan reset otomatis saat logout lewat `useAuth.subscribe` |

Install Redux DevTools di browser untuk melihat setiap action.

### 4.5 Context (berbagi nilai tanpa props drilling)

```js
// contexts/initialContext.js
import { createContext } from "react"
export const socketContext = createContext({ isConnected: false, onlineCount: 0 })
```

```jsx
// contexts/SocketProvider.jsx
export default function SocketProvider({ children }) {
  const [onlineCount, setOnlineCount] = useState(0)
  // ...
  return (
    <socketContext.Provider value={{ isConnected, onlineCount }}>
      {children}
    </socketContext.Provider>
  )
}
```

```jsx
// main.jsx
<SocketProvider>
  <App />
</SocketProvider>

// di komponen mana pun
const { onlineCount } = useContext(socketContext)
```

Pilih alat yang tepat:

- **Zustand**: data aplikasi dan aksi async (auth, list, favorit).
- **Context**: nilai yang "melingkupi" aplikasi dan jarang berubah, atau yang lahir dari efek (status socket, tema, bahasa).

### 4.6 Socket.IO di client

```js
// socket/socket.js
import { io } from "socket.io-client"
import { socketUrl } from "../constants/baseUrl"
export const socket = io(socketUrl, { autoConnect: false })
```

Konek sekali di Provider, setelah `auth` di-set:

```js
useEffect(() => {
  function handleOnline(count) { setOnlineCount(count) }

  socket.auth = { token }        // dibaca server di socket.handshake.auth
  socket.connect()
  socket.on("online:update", handleOnline)

  return () => {                 // cleanup: lepas listener + putus koneksi
    socket.off("online:update", handleOnline)
    socket.disconnect()
  }
}, [token])                      // login atau logout = konek ulang dengan token baru
```

Di halaman yang butuh event tertentu, cukup pasang listener lalu lepas lagi:

```js
useEffect(() => {
  function handleUpdate(newMessage) {
    setMessages((prev) => [...prev, newMessage])
  }
  socket.on("message:update", handleUpdate)
  socket.emit("message:load")
  return () => socket.off("message:update", handleUpdate)
}, [])

function handleSubmit(e) {
  e.preventDefault()
  socket.emit("message:new", messageSent)
  setMessageSent("")
}
```

Lihat [client/src/contexts/SocketProvider.jsx](../client/src/contexts/SocketProvider.jsx), [client/src/views/CrewChat.jsx](../client/src/views/CrewChat.jsx), dan [client/src/views/SpotList.jsx](../client/src/views/SpotList.jsx) (yang me-refresh list saat ada `spot:created`).

---

## 5. Checklist project baru

**Server**

- [ ] `npm init -y` lalu `npm i express sequelize pg bcryptjs jsonwebtoken dotenv socket.io`
- [ ] `npm i -D nodemon jest supertest socket.io-client sequelize-cli`
- [ ] `.sequelizerc`, lalu `npx sequelize-cli init`; buat model dan migration
- [ ] `app.js` (tanpa listen) dan `server.js` (createServer + initSocket + listen)
- [ ] `errorHandler`, `authentication`, `authorization`
- [ ] `.env.example` berisi semua variabel (tanpa nilai rahasia)
- [ ] Test ≥ 90% coverage

**Client**

- [ ] `npm create vite@latest client -- --template react`
- [ ] `npm i react-router axios zustand immer socket.io-client`
- [ ] `constants/baseUrl.js`, `helpers/api.js`
- [ ] `stores/useAuth.js` (token di localStorage)
- [ ] `views/BaseLayout.jsx`, `App.jsx` dengan navguard
- [ ] `socket/socket.js`, `contexts/initialContext.js`, `contexts/SocketProvider.jsx`, lalu bungkus di `main.jsx`
- [ ] Proxy `/api` dan `/socket.io` (`ws: true`) di `vite.config.js`

---

## 6. Deploy

| Bagian | Layanan | Catatan |
|---|---|---|
| Database | Supabase Postgres | `DATABASE_URL` di `.env` server; `NODE_ENV=production npm run db:migrate` |
| API | AWS EC2 (Ubuntu) + nginx + pm2 | nginx port 80 → 3000; `pm2 start src/server.js --name nama-api` |
| Client | Vercel | Root directory `client`; `vercel.json` untuk rewrite `/api` dan SPA fallback |

Update server setelah push:

```bash
cd ~/Project/server && git pull && npm ci && pm2 restart nama-api
```

### Realtime di production

Rewrite Vercel **tidak bisa** meneruskan WebSocket. Halaman Vercel juga HTTPS, jadi browser memblokir koneksi ke `ws://` atau `http://` (mixed content). Supaya socket jalan di production:

1. **Beri API alamat HTTPS.** Cara gratis tanpa beli domain: pakai `IP-PUBLIK.sslip.io` sebagai `server_name` di nginx, lalu jalankan certbot. Port 443 harus terbuka di Security Group.

   ```bash
   sudo apt install -y certbot python3-certbot-nginx
   sudo certbot --nginx -d IP-PUBLIK.sslip.io --no-redirect
   ```

   `--no-redirect` menjaga `http://IP` tetap jalan untuk rewrite Vercel. Sertifikat diperpanjang otomatis oleh timer certbot. Kalau IP EC2 berubah (instance di-stop tanpa Elastic IP), ulangi langkah ini dengan IP baru.
2. **Izinkan upgrade WebSocket** di blok `location /` nginx:

   ```nginx
   proxy_http_version 1.1;
   proxy_set_header Upgrade $http_upgrade;
   proxy_set_header Connection "upgrade";
   ```

3. **Tambahkan domain Vercel** ke `CORS_ORIGIN` di `.env` server (dipakai juga oleh Socket.IO), lalu restart.

   > **Jebakan pm2.** Kalau variabel itu pernah ikut tersimpan di environment pm2, `dotenv` **tidak menimpanya**, jadi perubahan di `.env` diabaikan. Cek dengan `pm2 env 0`. Kalau nilainya masih lama, restart sambil memberi nilai baru, lalu simpan:
   >
   > ```bash
   > CORS_ORIGIN=http://localhost:5173,https://app-kamu.vercel.app pm2 restart nama-api --update-env && pm2 save
   > ```
4. **Set env di Vercel**: `VITE_SOCKET_URL=https://IP-PUBLIK.sslip.io`, lalu redeploy.

Tanpa langkah ini, semua fitur REST tetap jalan. Hanya fitur realtime (chat, online count) yang tidak konek.
