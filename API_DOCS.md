# UrbanCut API - Documentacion Completa de Endpoints

## 1) Base y Convenciones

- Base URL local: http://localhost:3000
- Base URL produccion: https://api.urbancut.pe
- Auth header: Authorization: Bearer <accessToken>

### Roles de usuario

- customer
- barbershop_owner
- barber
- admin

### Formato de respuesta global

Salvo endpoints de webhook y algunos 204, la API responde con este sobre global:

```json
{
  "success": true,
  "data": {},
  "message": "optional",
  "timestamp": "2026-03-10T22:20:00.000Z"
}
```

### Errores comunes

- 400: Bad Request (validacion o reglas de negocio)
- 401: Unauthorized (token faltante/invalido)
- 403: Forbidden (rol o propiedad no permitida)
- 404: Not Found
- 409: Conflict

## 2) Auth

### POST /auth/register
Uso: registrar usuario.

Body:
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

Respuesta (200/201):
```json
{
  "success": true,
  "data": {
    "accessToken": "jwt",
    "refreshToken": "jwt",
    "user": {
      "id": "uuid",
      "email": "diego@urbancut.pe",
      "firstName": "Diego",
      "lastName": "Perez",
      "role": "customer"
    }
  }
}
```

### POST /auth/login
Uso: login con email y password.

Body:
```json
{
  "email": "diego@urbancut.pe",
  "password": "SecurePass123!"
}
```

Respuesta: misma estructura que register.

### POST /auth/refresh
Uso: refrescar access token.

Body:
```json
{
  "refreshToken": "jwt"
}
```

Respuesta:
```json
{
  "success": true,
  "data": {
    "accessToken": "jwt",
    "refreshToken": "jwt"
  }
}
```

### POST /auth/logout
Auth: JWT
Uso: cerrar sesion.

Respuesta: 204 No Content.

### GET /auth/google
Uso: iniciar OAuth Google.

Respuesta: redireccion.

### GET /auth/google/callback
Uso: callback OAuth.

Respuesta: tokens + usuario.

### POST /auth/forgot-password
Uso: solicitar reseteo.

Body:
```json
{ "email": "diego@urbancut.pe" }
```

Respuesta:
```json
{
  "success": true,
  "data": {
    "message": "If the email exists, a reset link has been sent."
  }
}
```

### POST /auth/reset-password
Uso: resetear password con token.

Body:
```json
{
  "token": "reset-token",
  "newPassword": "NuevaPass123!"
}
```

Respuesta:
```json
{
  "success": true,
  "data": {
    "message": "Password reset successfully."
  }
}
```

## 3) Users

Auth: JWT (todos)

### GET /users/me
Uso: perfil del usuario autenticado.

Respuesta:
```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "firstName": "Diego",
    "lastName": "Perez",
    "email": "diego@urbancut.pe",
    "role": "customer"
  }
}
```

### PATCH /users/me
Uso: actualizar perfil.

Body (opcional):
```json
{
  "firstName": "Diego",
  "lastName": "Perez",
  "phone": "+51999999999",
  "avatarUrl": "https://...",
  "fcmToken": "token"
}
```

Respuesta: usuario actualizado.

### PATCH /users/me/location
Uso: actualizar ubicacion.

Body:
```json
{
  "latitude": -12.0464,
  "longitude": -77.0428
}
```

Respuesta: usuario actualizado o mensaje de confirmacion.

### PATCH /users/me/fcm-token
Uso: actualizar token push.

Body:
```json
{ "fcmToken": "token" }
```

Respuesta:
```json
{
  "success": true,
  "data": {
    "message": "FCM token updated"
  }
}
```

### GET /users
Auth: JWT + rol admin
Uso: listar usuarios.

### GET /users/:id
Auth: JWT + rol admin
Uso: obtener usuario por id.

### DELETE /users/:id
Auth: JWT + rol admin
Uso: desactivar usuario.

Respuesta: 204 No Content.

## 4) Barbershops

### POST /barbershops
Auth: JWT + rol barbershop_owner o admin
Uso: crear barberia.

Body:
```json
{
  "name": "Urban Fade Studio",
  "description": "Premium",
  "address": "Av. Larco 1234",
  "city": "Lima",
  "district": "Miraflores",
  "latitude": -12.1191,
  "longitude": -77.0353,
  "phone": "+51987654321",
  "email": "info@urbanfade.pe",
  "membershipPlan": "basic",
  "businessHours": {
    "monday": { "open": "09:00", "close": "20:00", "isOpen": true }
  },
  "paymentSettings": {
    "acceptedMethods": ["cash", "yape", "plin", "stripe"],
    "yapeNumber": "+51987654321",
    "plinNumber": "+51911222333",
    "cashEnabled": true,
    "cashInstructions": "Pagar en caja",
    "settlementAccount": "Cuenta BCP: ..."
  },
  "bookingSettings": {
    "minimumAdvanceHours": 2,
    "cancellationLimitHours": 24,
    "noShowGraceMinutes": 20,
    "noShowEnabled": true
  }
}
```

Respuesta: barberia creada.

### GET /barbershops
Publico
Uso: listar barberias activas con filtros.

Query opcional:
- search
- city
- district
- minRating
- latitude
- longitude
- maxDistance
- page
- limit

Respuesta:
```json
{
  "success": true,
  "data": {
    "data": [],
    "total": 0,
    "page": 1,
    "limit": 20
  }
}
```

### GET /barbershops/featured
Publico
Uso: destacadas.

### GET /barbershops/nearby
Publico
Uso: cercanas por geolocalizacion.

Query:
- lat (required)
- lng (required)
- radius (optional)

### GET /barbershops/my
Auth: JWT + rol barbershop_owner
Uso: barberias del dueno actual.

### GET /barbershops/:id/settings
Auth: JWT + rol barbershop_owner o admin
Uso: obtener configuracion de pago y reserva.

Respuesta:
```json
{
  "success": true,
  "data": {
    "paymentSettings": {
      "acceptedMethods": ["cash", "yape"],
      "cashEnabled": true,
      "yapeNumber": "+51987654321"
    },
    "bookingSettings": {
      "minimumAdvanceHours": 2,
      "cancellationLimitHours": 24,
      "noShowGraceMinutes": 20,
      "noShowEnabled": true
    }
  }
}
```

### GET /barbershops/:id/dashboard-owner
Auth: JWT + rol barbershop_owner
Uso: dashboard mobile del dueno.

Respuesta:
```json
{
  "success": true,
  "data": {
    "cards": {
      "appointmentsToday": 12,
      "todayIncome": 380,
      "totalClients": 95,
      "rating": 4.7
    },
    "weeklyIncome": [
      { "day": "L", "date": "2026-03-09", "income": 120 }
    ],
    "monthlySummary": {
      "totalAppointments": 120,
      "completed": 95,
      "cancelled": 12,
      "newClients": 18
    },
    "popularServices": [
      { "serviceId": "uuid", "name": "Corte Clasico", "appointments": 30 }
    ]
  }
}
```

### GET /barbershops/:id
Publico
Uso: detalle de barberia.

### PATCH /barbershops/:id
Auth: JWT + rol barbershop_owner o admin
Uso: actualizar barberia y/o settings.

Body: parcial del DTO de creacion.

### PATCH /barbershops/:id/approve
Auth: JWT + rol admin
Uso: aprobar barberia.

### PATCH /barbershops/:id/suspend
Auth: JWT + rol admin
Uso: suspender barberia.

## 5) Barbers (Owner)

Base path: /barbershops/:barbershopId/barbers

### POST /barbershops/:barbershopId/barbers
Auth: JWT + rol barbershop_owner
Uso: crear barbero.

Body:
```json
{
  "firstName": "Carlos",
  "lastName": "Mendez",
  "bio": "Especialista en fades",
  "yearsExperience": 5,
  "workingDays": ["monday", "tuesday"],
  "workingHours": { "start": "09:00", "end": "18:00" },
  "userId": "uuid-opcional-del-usuario-trabajador"
}
```

### GET /barbershops/:barbershopId/barbers
Publico
Uso: listar barberos de la barberia.

### GET /barbershops/:barbershopId/barbers/:id/slots
Publico
Uso: slots disponibles de un barbero.

Query:
- date (required)
- duration (optional, default 30)

### PATCH /barbershops/:barbershopId/barbers/:id
Auth: JWT + rol barbershop_owner
Uso: actualizar barbero.

## 6) Barber Worker

Base path: /barbers/me
Auth: JWT + rol barber

### GET /barbers/me/dashboard
Uso: dashboard del trabajador (rating, clientes, citas del dia).

Query:
- date (optional, YYYY-MM-DD)

Respuesta:
```json
{
  "success": true,
  "data": {
    "barber": {
      "id": "uuid",
      "firstName": "Carlos",
      "lastName": "Mendez"
    },
    "cards": {
      "rating": 4.8,
      "totalReviews": 40,
      "todayAppointments": 6,
      "totalClients": 120
    },
    "agenda": [],
    "clients": []
  }
}
```

### GET /barbers/me/agenda
Uso: agenda por fecha.

Query:
- date (optional)

### GET /barbers/me/clients
Uso: clientes asociados automaticamente por reservas con ese barbero.

### POST /barbers/me/services
Uso: crear servicio asociado al trabajador actual.

Body:
```json
{
  "name": "Corte + Barba",
  "description": "...",
  "price": 45,
  "durationMinutes": 60,
  "category": "Combos",
  "imageUrl": "https://..."
}
```

## 7) Services

Base path: /barbershops/:barbershopId/services

### POST /barbershops/:barbershopId/services
Auth: JWT + rol barbershop_owner
Uso: crear servicio.

Body:
```json
{
  "name": "Corte Clasico",
  "description": "...",
  "price": 35,
  "durationMinutes": 40,
  "category": "Cortes",
  "imageUrl": "https://...",
  "assignedBarberIds": ["uuid-barber-1", "uuid-barber-2"]
}
```

### GET /barbershops/:barbershopId/services
Publico
Uso: listar servicios activos.

### PATCH /barbershops/:barbershopId/services/:id
Auth: JWT + rol barbershop_owner
Uso: actualizar servicio.

### DELETE /barbershops/:barbershopId/services/:id
Auth: JWT + rol barbershop_owner
Uso: desactivar servicio.

Respuesta: 204 No Content.

## 8) Appointments

Base path: /appointments
Auth base: JWT

### POST /appointments
Auth: rol customer
Uso: crear cita.

Body:
```json
{
  "barbershopId": "uuid",
  "barberId": "uuid",
  "serviceId": "uuid",
  "appointmentDate": "2026-03-20",
  "startTime": "10:00",
  "customerNotes": "Quiero fade medio",
  "paymentMethod": "cash"
}
```

Reglas de negocio:
- respeta minimumAdvanceHours
- valida metodos de pago habilitados por barberia
- valida cancellationLimitHours para cancelacion
- valida no-show con noShowGraceMinutes

### GET /appointments/my
Auth: rol customer
Uso: citas del cliente.

Query opcional:
- status
- dateFrom
- dateTo
- page
- limit

### GET /appointments/barbershop/:barbershopId
Auth: rol barbershop_owner
Uso: citas de la barberia.

### GET /appointments/barbershop/:barbershopId/revenue
Auth: rol barbershop_owner
Uso: estadisticas de ingresos.

### GET /appointments/slots/:barberId
Auth: JWT
Uso: horarios ocupados de barbero.

Query:
- date (required)

### GET /appointments/:id
Auth: JWT
Uso: obtener cita por id.

### PATCH /appointments/:id/cancel
Auth: rol customer
Uso: cancelar cita por cliente.

Body:
```json
{ "reason": "No podre asistir" }
```

### PATCH /appointments/:id/barbershop-cancel
Auth: rol barbershop_owner
Uso: cancelar cita por barberia.

Body:
```json
{ "reason": "Barbero indispuesto" }
```

### PATCH /appointments/:id/complete
Auth: rol barbershop_owner
Uso: marcar cita completada.

### PATCH /appointments/:id/no-show
Auth: rol barbershop_owner
Uso: marcar no-show.

## 9) Payments

Base path: /payments

### POST /payments/initiate
Auth: JWT + rol customer
Uso: iniciar pago de una cita.

Body:
```json
{
  "appointmentId": "uuid",
  "provider": "cash",
  "paymentMethodId": "pm_xxx_opcional"
}
```

provider permitido:
- stripe
- mercadopago
- yape
- plin
- cash

Respuestas segun provider:

- stripe:
```json
{
  "success": true,
  "data": {
    "provider": "stripe",
    "paymentIntentId": "pi_xxx",
    "clientSecret": "xxx",
    "amount": 35
  }
}
```

- mercadopago:
```json
{
  "success": true,
  "data": {
    "provider": "mercadopago",
    "preferenceId": "xxx",
    "initPoint": "https://...",
    "sandboxInitPoint": "https://...",
    "amount": 35
  }
}
```

- yape/plin:
```json
{
  "success": true,
  "data": {
    "provider": "yape",
    "message": "Please complete payment via YAPE",
    "amount": 35,
    "destination": "+51987654321",
    "instructions": "Envia el monto...",
    "settlementAccount": "Cuenta BCP: ..."
  }
}
```

- cash:
```json
{
  "success": true,
  "data": {
    "provider": "cash",
    "amount": 35,
    "message": "Appointment confirmed. Payment will be collected in cash at the barbershop.",
    "instructions": "Paga en efectivo al llegar..."
  }
}
```

### POST /payments/stripe/webhook
Publico
Uso: webhook Stripe.

### POST /payments/mercadopago/webhook
Publico
Uso: webhook MercadoPago.

### GET /payments/appointment/:appointmentId
Auth: JWT
Uso: listar pagos de una cita.

## 10) Reviews

Base path: /reviews

### POST /reviews
Auth: JWT + rol customer
Uso: crear resena de cita completada.

Body:
```json
{
  "appointmentId": "uuid",
  "rating": 5,
  "comment": "Excelente",
  "images": ["https://..."],
  "isPublic": true
}
```

### GET /reviews/barbershop/:id
Publico
Uso: listar resenas por barberia.

## 11) Promotions

Base path: /promotions

### POST /promotions/barbershop/:barbershopId
Auth: JWT + rol barbershop_owner
Uso: crear promocion.

### GET /promotions/active
Publico
Uso: promociones activas.

### GET /promotions/barbershop/:barbershopId
Publico
Uso: promociones de una barberia.

### DELETE /promotions/:id
Auth: JWT + rol barbershop_owner
Uso: desactivar promocion.

## 12) Favorites

Base path: /favorites
Auth: JWT

### POST /favorites/:barbershopId
Uso: agregar favorito.

### DELETE /favorites/:barbershopId
Uso: quitar favorito.

### GET /favorites
Uso: listar favoritos del usuario.

### GET /favorites/:barbershopId/check
Uso: validar si ya esta en favoritos.

Respuesta tipica:
```json
{
  "success": true,
  "data": {
    "isFavorite": true
  }
}
```

## 13) Memberships

Base path: /memberships

### GET /memberships/plans
Publico
Uso: obtener planes disponibles.

### GET /memberships/barbershop/:barbershopId
Auth: JWT
Uso: historial de membresias de la barberia.

### GET /memberships/barbershop/:barbershopId/active
Auth: JWT
Uso: membresia activa.

### POST /memberships/barbershop/:barbershopId/subscribe
Auth: JWT
Uso: suscribir barberia.

Body:
```json
{
  "plan": "basic",
  "paymentReference": "opcional"
}
```

## 14) Notifications

Base path: /notifications
Auth: JWT

### GET /notifications
Uso: listar notificaciones del usuario.

### GET /notifications/unread-count
Uso: contar no leidas.

### PATCH /notifications/:id/read
Uso: marcar una como leida.

### PATCH /notifications/read-all
Uso: marcar todas como leidas.

## 15) Uploads

Base path: /uploads
Auth: JWT

### POST /uploads/image/:folder
Uso: subir imagen con multipart/form-data.

- field del archivo: file
- folders validos: avatars, barbershops, barbers, services, promotions

Respuesta tipica:
```json
{
  "success": true,
  "data": {
    "url": "https://...",
    "key": "services/uuid.png"
  }
}
```

### GET /uploads/presigned-url
Uso: obtener URL prefirmada para subida directa.

Query:
- folder (required)
- contentType (required)
- ext (required)

### DELETE /uploads/:key
Uso: eliminar archivo por key (URL-encoded).

## 16) Recomendaciones para Mobile

- Guardar accessToken y refreshToken.
- Si 401, llamar /auth/refresh y reintentar.
- Para dashboard dueno usar /barbershops/:id/dashboard-owner.
- Para dashboard trabajador usar /barbers/me/dashboard.
- Antes de reservar, consultar /barbershops/:id/settings para mostrar reglas y metodos de pago.

## 17) Changelog rapido (Marzo 2026)

- Se agrego rol barber.
- Se agrego configuracion de pagos y reserva por barberia.
- Se agrego no-show configurable.
- Se agregaron endpoints mobile para dashboard owner y barber worker.
