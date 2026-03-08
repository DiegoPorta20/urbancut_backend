# UrbanCut API — Documentación de Endpoints

> **Base URL:** `http://localhost:3000` (desarrollo) / `https://api.urbancut.pe` (producción)
>
> **Autenticación:** JWT Bearer Token.
> Incluir en headers: `Authorization: Bearer <accessToken>`
>
> **Roles disponibles:** `customer` | `barbershop_owner` | `admin`

---

## Índice
1. [Auth](#1-auth)
2. [Users](#2-users)
3. [Barbershops](#3-barbershops)
4. [Barbers](#4-barbers)
5. [Services](#5-services)
6. [Appointments](#6-appointments)
7. [Payments](#7-payments)
8. [Reviews](#8-reviews)
9. [Promotions](#9-promotions)
10. [Memberships](#10-memberships)
11. [Favorites](#11-favorites)
12. [Notifications](#12-notifications)
13. [Uploads](#13-uploads)

---

## 1. Auth

### POST `/auth/register`
Registra un nuevo usuario. **Público.**

**Body:**
```json
{
  "firstName": "Diego",
  "lastName": "Perez",
  "email": "diego@urbancut.pe",
  "password": "SecurePass123!",
  "role": "customer",
  "phone": "+51999999999",
  "acceptedTerms": true
}
```
- `role`: opcional. Valores: `customer` (default), `barbershop_owner`
- `phone`: opcional

**Response 201:**
```json
{
  "accessToken": "eyJ...",
  "refreshToken": "eyJ...",
  "user": {
    "id": "uuid",
    "email": "diego@urbancut.pe",
    "firstName": "Diego",
    "lastName": "Perez",
    "role": "customer",
    "avatarUrl": null
  }
}
```

---

### POST `/auth/login`
Inicia sesión con email y contraseña. **Público.**

**Body:**
```json
{
  "email": "diego@urbancut.pe",
  "password": "SecurePass123!"
}
```

**Response 200:**
```json
{
  "accessToken": "eyJ...",
  "refreshToken": "eyJ...",
  "user": {
    "id": "uuid",
    "email": "diego@urbancut.pe",
    "firstName": "Diego",
    "lastName": "Perez",
    "role": "customer",
    "avatarUrl": null
  }
}
```

---

### POST `/auth/refresh`
Renueva el access token. **Público.**

**Body:**
```json
{
  "refreshToken": "eyJ..."
}
```

**Response 200:**
```json
{
  "accessToken": "eyJ...",
  "refreshToken": "eyJ..."
}
```

---

### POST `/auth/logout`
Cierra sesión e invalida el refresh token. **Requiere JWT.**

**Headers:** `Authorization: Bearer <accessToken>`

**Response 204:** (sin cuerpo)

---

### GET `/auth/google`
Inicia el flujo OAuth con Google. Redirige al navegador. **Público.**

---

### GET `/auth/google/callback`
Callback de Google OAuth. Manejado automáticamente. **Público.**

---

### POST `/auth/forgot-password`
Solicita un enlace de restablecimiento de contraseña por email. **Público.**

**Body:**
```json
{
  "email": "diego@urbancut.pe"
}
```

**Response 200:**
```json
{
  "message": "If the email exists, a reset link has been sent."
}
```

---

### POST `/auth/reset-password`
Restablece la contraseña con un token. **Público.**

**Body:**
```json
{
  "token": "reset-token-string",
  "newPassword": "NuevaPass123!"
}
```

**Response 200:**
```json
{
  "message": "Password reset successfully."
}
```

---

## 2. Users

> Todos los endpoints requieren `Authorization: Bearer <accessToken>`

### GET `/users/me`
Obtiene el perfil del usuario autenticado.

**Response 200:**
```json
{
  "data": {
    "id": "uuid",
    "firstName": "Diego",
    "lastName": "Perez",
    "email": "diego@urbancut.pe",
    "phone": "+51999999999",
    "role": "customer",
    "avatarUrl": null,
    "latitude": null,
    "longitude": null
  }
}
```

---

### PATCH `/users/me`
Actualiza el perfil del usuario autenticado.

**Body (todos opcionales):**
```json
{
  "firstName": "Diego",
  "lastName": "Perez",
  "phone": "+51999999999",
  "avatarUrl": "https://cdn.urbancut.pe/avatars/foto.jpg",
  "fcmToken": "firebase-token-string"
}
```

---

### PATCH `/users/me/location`
Actualiza la ubicación GPS del usuario.

**Body:**
```json
{
  "latitude": -12.0464,
  "longitude": -77.0428
}
```

**Response 200:**
```json
{ "message": "Location updated" }
```

---

### PATCH `/users/me/fcm-token`
Actualiza el token de notificaciones push (Firebase).

**Body:**
```json
{
  "fcmToken": "firebase-token-string"
}
```

**Response 200:**
```json
{ "message": "FCM token updated" }
```

---

### GET `/users` *(Solo admin)*
Lista todos los usuarios.

---

### GET `/users/:id` *(Solo admin)*
Obtiene un usuario por ID.

---

### DELETE `/users/:id` *(Solo admin)*
Desactiva un usuario.

**Response 204:** (sin cuerpo)

---

## 3. Barbershops

### POST `/barbershops`
Registra una nueva barbería. **Requiere JWT + rol `barbershop_owner` o `admin`.**

**Body:**
```json
{
  "name": "Urban Fade Studio",
  "description": "Premium barbershop en Miraflores",
  "address": "Av. Larco 1234, Miraflores",
  "city": "Lima",
  "district": "Miraflores",
  "latitude": -12.1191,
  "longitude": -77.0353,
  "phone": "+51987654321",
  "email": "info@urbanfade.pe",
  "membershipPlan": "basic",
  "businessHours": {
    "monday":    { "open": "09:00", "close": "20:00", "isOpen": true },
    "tuesday":   { "open": "09:00", "close": "20:00", "isOpen": true },
    "wednesday": { "open": "09:00", "close": "20:00", "isOpen": true },
    "thursday":  { "open": "09:00", "close": "20:00", "isOpen": true },
    "friday":    { "open": "09:00", "close": "20:00", "isOpen": true },
    "saturday":  { "open": "09:00", "close": "18:00", "isOpen": true },
    "sunday":    { "open": "10:00", "close": "14:00", "isOpen": false }
  }
}
```
- `membershipPlan`: opcional. Valores: `basic`, `premium`, `enterprise`
- `businessHours`: opcional

---

### GET `/barbershops` *(Público)*
Lista todas las barberías activas con filtros.

**Query params (todos opcionales):**
| Param | Tipo | Descripción |
|---|---|---|
| `search` | string | Búsqueda por nombre |
| `city` | string | Filtrar por ciudad |
| `district` | string | Filtrar por distrito |
| `minRating` | number | Rating mínimo (1-5) |
| `maxDistance` | number | Distancia máxima en km |
| `latitude` | number | Latitud del usuario |
| `longitude` | number | Longitud del usuario |
| `page` | number | Página (default: 1) |
| `limit` | number | Items por página (default: 20) |

**Ejemplo:** `GET /barbershops?city=Lima&district=Miraflores&page=1&limit=10`

---

### GET `/barbershops/featured` *(Público)*
Obtiene las barberías destacadas.

---

### GET `/barbershops/nearby` *(Público)*
Obtiene barberías cercanas a una ubicación.

**Query params:**
| Param | Tipo | Requerido | Descripción |
|---|---|---|---|
| `lat` | number | ✅ | Latitud |
| `lng` | number | ✅ | Longitud |
| `radius` | number | ❌ | Radio en km (default: 10) |

**Ejemplo:** `GET /barbershops/nearby?lat=-12.0464&lng=-77.0428&radius=5`

---

### GET `/barbershops/my`
Obtiene las barberías del dueño autenticado. **Requiere JWT + rol `barbershop_owner`.**

---

### GET `/barbershops/:id` *(Público)*
Obtiene el detalle de una barbería.

**Param:** `id` = UUID de la barbería

---

### PATCH `/barbershops/:id`
Actualiza una barbería. **Requiere JWT + rol `barbershop_owner` o `admin`.**

**Body (todos opcionales):**
```json
{
  "name": "Urban Fade Studio V2",
  "description": "Nueva descripción",
  "address": "Av. Nueva 567",
  "phone": "+51987654321",
  "coverImageUrl": "https://cdn.urbancut.pe/barbershops/cover.jpg",
  "logoUrl": "https://cdn.urbancut.pe/barbershops/logo.jpg",
  "instagramHandle": "@urbanfade",
  "businessHours": { ... }
}
```

---

### PATCH `/barbershops/:id/approve` *(Solo admin)*
Aprueba una barbería.

---

### PATCH `/barbershops/:id/suspend` *(Solo admin)*
Suspende una barbería.

---

## 4. Barbers

> Base path: `/barbershops/:barbershopId/barbers`

### POST `/barbershops/:barbershopId/barbers`
Agrega un barbero a la barbería. **Requiere JWT + rol `barbershop_owner`.**

**Param:** `barbershopId` = UUID de la barbería

**Body:**
```json
{
  "firstName": "Carlos",
  "lastName": "Mendez",
  "bio": "Especialista en fade y diseños",
  "yearsExperience": 5,
  "avatarUrl": "https://cdn.urbancut.pe/barbers/carlos.jpg",
  "workingDays": ["monday", "tuesday", "wednesday", "thursday", "friday"],
  "workingHours": { "start": "09:00", "end": "18:00" }
}
```
- `bio`, `yearsExperience`, `avatarUrl`, `workingDays`, `workingHours`: opcionales

---

### GET `/barbershops/:barbershopId/barbers` *(Público)*
Lista los barberos de una barbería.

---

### GET `/barbershops/:barbershopId/barbers/:id/slots` *(Público)*
Obtiene los slots de tiempo disponibles de un barbero para una fecha.

**Query params:**
| Param | Tipo | Requerido | Descripción |
|---|---|---|---|
| `date` | string | ✅ | Fecha en formato `YYYY-MM-DD` |
| `duration` | number | ❌ | Duración en minutos (default: 30) |

**Ejemplo:** `GET /barbershops/uuid/barbers/uuid/slots?date=2026-03-15&duration=30`

**Response 200:**
```json
{
  "data": ["09:00", "09:30", "10:00", "10:30", "11:00"]
}
```

---

### PATCH `/barbershops/:barbershopId/barbers/:id`
Actualiza los datos de un barbero. **Requiere JWT + rol `barbershop_owner`.**

**Body (todos opcionales):**
```json
{
  "firstName": "Carlos",
  "lastName": "Mendez",
  "bio": "Nueva bio",
  "yearsExperience": 6,
  "avatarUrl": "https://...",
  "workingDays": ["monday", "friday"],
  "workingHours": { "start": "10:00", "end": "19:00" },
  "isActive": true
}
```

---

## 5. Services

> Base path: `/barbershops/:barbershopId/services`

### POST `/barbershops/:barbershopId/services`
Agrega un servicio a la barbería. **Requiere JWT + rol `barbershop_owner`.**

**Body:**
```json
{
  "name": "Classic Cut",
  "description": "Corte tradicional con tijera y máquina",
  "price": 25.00,
  "durationMinutes": 30,
  "category": "Haircuts",
  "imageUrl": "https://cdn.urbancut.pe/services/classic.jpg"
}
```
- `description`, `category`, `imageUrl`: opcionales

---

### GET `/barbershops/:barbershopId/services` *(Público)*
Lista los servicios de una barbería.

**Response 200:**
```json
{
  "data": [
    {
      "id": "uuid",
      "name": "Classic Cut",
      "description": "...",
      "price": 25.00,
      "durationMinutes": 30,
      "category": "Haircuts",
      "isActive": true
    }
  ]
}
```

---

### PATCH `/barbershops/:barbershopId/services/:id`
Actualiza un servicio. **Requiere JWT + rol `barbershop_owner`.**

**Body (todos opcionales):**
```json
{
  "name": "Premium Cut",
  "description": "Nueva descripción",
  "price": 35.00,
  "durationMinutes": 45,
  "category": "Premium",
  "isActive": true
}
```

---

### DELETE `/barbershops/:barbershopId/services/:id`
Elimina un servicio. **Requiere JWT + rol `barbershop_owner`.**

**Response 204:** (sin cuerpo)

---

## 6. Appointments

> Todos los endpoints requieren `Authorization: Bearer <accessToken>`

### POST `/appointments`
Crea una nueva cita. **Rol `customer`.**

**Body:**
```json
{
  "barbershopId": "uuid-barbershop",
  "barberId": "uuid-barber",
  "serviceId": "uuid-service",
  "appointmentDate": "2026-03-15",
  "startTime": "10:00",
  "customerNotes": "Quiero el corte clásico"
}
```
- `customerNotes`: opcional
- `startTime` formato: `HH:MM` (24h)
- `appointmentDate` formato: `YYYY-MM-DD`

**Response 201:**
```json
{
  "data": {
    "id": "uuid",
    "status": "pending",
    "appointmentDate": "2026-03-15",
    "startTime": "10:00",
    "endTime": "10:30",
    "totalPrice": 25.00,
    "barbershop": { ... },
    "barber": { ... },
    "service": { ... }
  }
}
```

---

### GET `/appointments/my`
Obtiene las citas del cliente autenticado. **Rol `customer`.**

**Query params (todos opcionales):**
| Param | Tipo | Descripción |
|---|---|---|
| `status` | string | Filtrar por estado: `pending`, `confirmed`, `completed`, `cancelled` |
| `dateFrom` | string | Fecha inicio `YYYY-MM-DD` |
| `dateTo` | string | Fecha fin `YYYY-MM-DD` |
| `page` | number | Página (default: 1) |
| `limit` | number | Items por página (default: 20) |

---

### GET `/appointments/barbershop/:barbershopId`
Obtiene las citas de una barbería. **Rol `barbershop_owner`.**

**Query params:** iguales a los de `/appointments/my`

---

### GET `/appointments/barbershop/:barbershopId/revenue`
Estadísticas de ingresos de una barbería. **Rol `barbershop_owner`.**

**Response 200:**
```json
{
  "data": {
    "totalRevenue": 1250.00,
    "totalAppointments": 50,
    "completedAppointments": 45,
    "cancelledAppointments": 5
  }
}
```

---

### GET `/appointments/slots/:barberId`
Obtiene los slots ocupados de un barbero en una fecha. **Requiere JWT.**

**Query params:**
| Param | Tipo | Requerido |
|---|---|---|
| `date` | string `YYYY-MM-DD` | ✅ |

**Ejemplo:** `GET /appointments/slots/uuid-barber?date=2026-03-15`

---

### GET `/appointments/:id`
Obtiene el detalle de una cita por ID. **Requiere JWT.**

---

### PATCH `/appointments/:id/cancel`
Cancela una cita (por el cliente). **Rol `customer`.**

**Body (opcional):**
```json
{
  "reason": "Motivo de cancelación"
}
```

---

### PATCH `/appointments/:id/barbershop-cancel`
Cancela una cita (por la barbería). **Rol `barbershop_owner`.**

**Body (opcional):**
```json
{
  "reason": "Motivo de cancelación"
}
```

---

### PATCH `/appointments/:id/complete`
Marca una cita como completada. **Rol `barbershop_owner`.**

---

## 7. Payments

### POST `/payments/initiate`
Inicia el pago de una cita. **Requiere JWT + rol `customer`.**

**Body:**
```json
{
  "appointmentId": "uuid-appointment",
  "provider": "stripe",
  "paymentMethodId": "pm_card_visa"
}
```
- `provider`: `stripe` | `mercadopago` | `yape` | `plin`
- `paymentMethodId`: opcional (requerido para Stripe)

**Response 200:**
```json
{
  "data": {
    "paymentIntentId": "pi_...",
    "clientSecret": "pi_..._secret_...",
    "amount": 25.00,
    "currency": "PEN"
  }
}
```

---

### POST `/payments/stripe/webhook` *(Público — solo para Stripe)*
Webhook de Stripe para confirmación de pagos. Uso interno.

**Headers:** `stripe-signature: <firma-de-stripe>`

---

### POST `/payments/mercadopago/webhook` *(Público — solo para MercadoPago)*
Webhook de MercadoPago. Uso interno.

---

### GET `/payments/appointment/:appointmentId`
Obtiene los pagos asociados a una cita. **Requiere JWT.**

---

## 8. Reviews

### POST `/reviews`
Crea una reseña para una cita completada. **Requiere JWT + rol `customer`.**

**Body:**
```json
{
  "appointmentId": "uuid-appointment",
  "rating": 5,
  "comment": "Excelente servicio, muy recomendado",
  "tags": ["puntual", "buen-trato", "buen-corte"]
}
```
- `comment`: opcional
- `tags`: opcional. Array de strings

---

### GET `/reviews/barbershop/:id` *(Público)*
Obtiene las reseñas de una barbería.

**Param:** `id` = UUID de la barbería

**Response 200:**
```json
{
  "data": [
    {
      "id": "uuid",
      "rating": 5,
      "comment": "Excelente servicio",
      "tags": ["puntual"],
      "customer": { "firstName": "Diego", "avatarUrl": null },
      "createdAt": "2026-03-08T10:00:00Z"
    }
  ]
}
```

---

## 9. Promotions

### POST `/promotions/barbershop/:barbershopId`
Crea una promoción para una barbería. **Requiere JWT + rol `barbershop_owner`.**

**Body:**
```json
{
  "title": "20% OFF en cortes",
  "description": "Descuento especial de temporada",
  "discountType": "percentage",
  "discountValue": 20,
  "startDate": "2026-03-10",
  "endDate": "2026-03-31",
  "imageUrl": "https://cdn.urbancut.pe/promotions/promo.jpg"
}
```

---

### GET `/promotions/active` *(Público)*
Obtiene todas las promociones activas.

---

### GET `/promotions/barbershop/:barbershopId` *(Público)*
Obtiene las promociones de una barbería específica.

---

### DELETE `/promotions/:id`
Desactiva una promoción. **Requiere JWT + rol `barbershop_owner`.**

---

## 10. Memberships

### GET `/memberships/plans` *(Público)*
Obtiene todos los planes de membresía disponibles.

**Response 200:**
```json
{
  "data": [
    { "plan": "basic", "price": 49.99, "features": [...] },
    { "plan": "premium", "price": 99.99, "features": [...] },
    { "plan": "enterprise", "price": 199.99, "features": [...] }
  ]
}
```

---

### GET `/memberships/barbershop/:barbershopId`
Historial de membresías de una barbería. **Requiere JWT.**

---

### GET `/memberships/barbershop/:barbershopId/active`
Membresía activa de una barbería. **Requiere JWT.**

---

### POST `/memberships/barbershop/:barbershopId/subscribe`
Suscribe una barbería a un plan. **Requiere JWT.**

**Body:**
```json
{
  "plan": "premium",
  "paymentReference": "ref-pago-externo"
}
```
- `plan`: `basic` | `premium` | `enterprise`
- `paymentReference`: opcional

---

## 11. Favorites

> Todos los endpoints requieren `Authorization: Bearer <accessToken>`

### POST `/favorites/:barbershopId`
Agrega una barbería a favoritos.

---

### DELETE `/favorites/:barbershopId`
Elimina una barbería de favoritos.

---

### GET `/favorites`
Obtiene la lista de barberías favoritas del usuario autenticado.

**Response 200:**
```json
{
  "data": [
    {
      "id": "uuid",
      "barbershop": {
        "id": "uuid",
        "name": "Urban Fade Studio",
        "logoUrl": "...",
        "rating": 4.8
      }
    }
  ]
}
```

---

### GET `/favorites/:barbershopId/check`
Verifica si una barbería está en favoritos.

**Response 200:**
```json
{
  "isFavorite": true
}
```

---

## 12. Notifications

> Todos los endpoints requieren `Authorization: Bearer <accessToken>`

### GET `/notifications`
Obtiene todas las notificaciones del usuario autenticado.

**Response 200:**
```json
{
  "data": [
    {
      "id": "uuid",
      "title": "Cita confirmada",
      "body": "Tu cita del 15 de marzo ha sido confirmada",
      "isRead": false,
      "type": "appointment_confirmed",
      "createdAt": "2026-03-08T10:00:00Z"
    }
  ]
}
```

---

### GET `/notifications/unread-count`
Obtiene el conteo de notificaciones no leídas.

**Response 200:**
```json
{
  "count": 3
}
```

---

### PATCH `/notifications/:id/read`
Marca una notificación como leída.

---

### PATCH `/notifications/read-all`
Marca todas las notificaciones como leídas.

---

## 13. Uploads

> Todos los endpoints requieren `Authorization: Bearer <accessToken>`

### POST `/uploads/image/:folder`
Sube una imagen a S3. **Content-Type: `multipart/form-data`**

**Param:** `folder` = `avatars` | `barbershops` | `barbers` | `services` | `promotions`

**Form data:**
| Campo | Tipo | Descripción |
|---|---|---|
| `file` | File | Imagen a subir (jpg, png, webp) |

**Response 201:**
```json
{
  "data": {
    "url": "https://cdn.urbancut.pe/avatars/uuid-filename.jpg",
    "key": "avatars/uuid-filename.jpg"
  }
}
```

**Ejemplo en Flutter:**
```dart
var request = http.MultipartRequest('POST', Uri.parse('$baseUrl/uploads/image/avatars'));
request.headers['Authorization'] = 'Bearer $token';
request.files.add(await http.MultipartFile.fromPath('file', imagePath));
var response = await request.send();
```

---

### GET `/uploads/presigned-url`
Obtiene una URL pre-firmada para subir directamente a S3 desde Flutter.

**Query params:**
| Param | Tipo | Requerido | Descripción |
|---|---|---|---|
| `folder` | string | ✅ | `avatars` \| `barbershops` \| `barbers` \| `services` \| `promotions` |
| `contentType` | string | ✅ | Ej: `image/jpeg` |
| `ext` | string | ✅ | Extensión: `jpg`, `png`, `webp` |

**Ejemplo:** `GET /uploads/presigned-url?folder=avatars&contentType=image/jpeg&ext=jpg`

**Response 200:**
```json
{
  "data": {
    "uploadUrl": "https://s3.amazonaws.com/...",
    "fileUrl": "https://cdn.urbancut.pe/avatars/uuid.jpg",
    "key": "avatars/uuid.jpg",
    "expiresIn": 300
  }
}
```

---

### DELETE `/uploads/:key`
Elimina un archivo de S3.

**Param:** `key` = la clave del archivo (URL-encoded si contiene `/`)

**Ejemplo:** `DELETE /uploads/avatars%2Fuuid.jpg`

**Response 200:** `{ "message": "File deleted" }`

---

## Manejo de Errores

Todas las respuestas de error siguen este formato:

```json
{
  "statusCode": 400,
  "message": "Descripción del error",
  "error": "Bad Request",
  "timestamp": "2026-03-08T10:00:00Z",
  "path": "/auth/register"
}
```

**Códigos comunes:**
| Código | Descripción |
|---|---|
| `400` | Datos inválidos en el body |
| `401` | Token expirado o inválido |
| `403` | Sin permisos para esta acción |
| `404` | Recurso no encontrado |
| `409` | Conflicto (ej: email ya registrado) |
| `422` | Entidad no procesable |
| `500` | Error interno del servidor |

---

## Flujo típico en Flutter

### 1. Login y almacenamiento de tokens
```dart
// POST /auth/login
final res = await http.post(Uri.parse('$base/auth/login'), body: {...});
final data = jsonDecode(res.body);
final accessToken = data['accessToken'];
final refreshToken = data['refreshToken'];
// Guardar en FlutterSecureStorage
```

### 2. Agregar el token en cada request
```dart
headers: {
  'Authorization': 'Bearer $accessToken',
  'Content-Type': 'application/json',
}
```

### 3. Renovar token cuando expire (401)
```dart
// POST /auth/refresh
final res = await http.post(Uri.parse('$base/auth/refresh'),
  body: jsonEncode({'refreshToken': refreshToken}));
final newToken = jsonDecode(res.body)['accessToken'];
```

### 4. Flujo de reserva de cita
1. `GET /barbershops?city=Lima` — listar barberías
2. `GET /barbershops/:id` — detalle de barbería
3. `GET /barbershops/:id/services` — ver servicios
4. `GET /barbershops/:id/barbers` — ver barberos
5. `GET /barbershops/:id/barbers/:barberId/slots?date=YYYY-MM-DD` — ver slots disponibles
6. `POST /appointments` — crear la cita
7. `POST /payments/initiate` — iniciar el pago
