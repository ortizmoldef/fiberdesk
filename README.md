# ◈ FiberDesk

### Gestión de clientes, instalaciones, técnicos e incidencias para operadores de fibra óptica

**FiberDesk** es una aplicación web full stack para empresas de telecomunicaciones. Centraliza en un solo panel la gestión de clientes, la planificación de instalaciones, el equipo técnico y el seguimiento de incidencias.

Este repositorio contiene el **frontend en Angular**. La API REST en Spring Boot está en **[fiberdeskapi](https://github.com/ortizmoldef/fiberdeskapi)**.

<p align="center">
  <img src="https://img.shields.io/badge/Angular-21-DD0031?style=for-the-badge&logo=angular&logoColor=white" alt="Angular 21">
  <img src="https://img.shields.io/badge/TypeScript-5.9-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript 5.9">
  <img src="https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white" alt="Tailwind CSS 4">
  <img src="https://img.shields.io/badge/Spring_Boot-4-6DB33F?style=for-the-badge&logo=springboot&logoColor=white" alt="Spring Boot 4">
  <img src="https://img.shields.io/badge/Java-21-ED8B00?style=for-the-badge&logo=openjdk&logoColor=white" alt="Java 21">
  <img src="https://img.shields.io/badge/MySQL-8-4479A1?style=for-the-badge&logo=mysql&logoColor=white" alt="MySQL 8">
</p>

<!-- Cuando publiques la demo, descomenta estas líneas:
<p align="center">
  <a href="https://TU-DEMO.netlify.app"><strong>🔗 Ver demo online</strong></a>
</p>
-->

---

## 🖥️ Capturas de pantalla

<table>
  <tr>
    <th align="center">Dashboard</th>
    <th align="center">Gestión de clientes</th>
  </tr>
  <tr>
    <td width="50%">
      <img src="https://github.com/user-attachments/assets/0d2c0a4a-4e5c-4c04-bf5b-df8c80902e12" width="100%" alt="Dashboard">
    </td>
    <td width="50%">
      <img src="https://github.com/user-attachments/assets/f877979c-0620-4449-88f2-3ad735bcd537" width="100%" alt="Gestión de clientes">
    </td>
  </tr>
  <tr>
    <th align="center">Modo oscuro</th>
    <th align="center">Modo claro</th>
  </tr>
  <tr>
    <td width="50%">
      <img src="https://github.com/user-attachments/assets/cada636a-9eef-4aa9-a3aa-1b5a177b48ea" width="100%" alt="Modo oscuro">
    </td>
    <td width="50%">
      <img src="https://github.com/user-attachments/assets/9b40701c-11a7-4cf3-9269-2f6670ccd2be" width="100%" alt="Modo claro">
    </td>
  </tr>
</table>

## ✨ Funcionalidades

- **Dashboard:** indicadores de clientes, instalaciones, técnicos e incidencias.
- **Clientes:** alta, edición, búsqueda, papelera y restauración.
- **Instalaciones:** programación, asignación de técnico y seguimiento por estados.
- **Técnicos:** alta, edición, desactivación y reactivación.
- **Incidencias:** prioridades, estados, asignación y resolución.
- **Usuarios y roles:** administración de cuentas con tres roles (Administrador, Supervisor y Técnico).
- **Perfil:** datos personales y cambio de contraseña verificando la actual.
- **Configuración:** datos de la empresa, preferencias y registro de actividad.
- **Modo claro y oscuro** con preferencia guardada, y **diseño responsive**.

## 🧠 Decisiones técnicas

- **Autenticación con JWT y tokens de renovación.** El token de acceso dura poco. El de renovación cambia en cada uso, se guarda cifrado con hash y caduca por inactividad.
- **Multiempresa.** La empresa se obtiene del token, nunca de la petición, y todas las consultas se filtran por ella. Una empresa no puede ver datos de otra.
- **Control de acceso por permisos.** Cada endpoint comprueba un permiso concreto (`clients.view`, `incidents.update`…). En Angular, un guard y la interfaz ocultan lo que el rol no puede usar.
- **Auditoría.** Cada creación, cambio o borrado registra quién lo hizo y los valores de antes y después.
- **Borrado lógico.** Clientes, instalaciones e incidencias van a una papelera y se pueden restaurar.
- **Frontend modular.** Componentes standalone de Angular organizados por funcionalidad, con un interceptor HTTP que añade el token a cada petición.

## 🛠️ Tecnologías

| Capa | Tecnologías |
|---|---|
| Frontend | Angular 21 (standalone), TypeScript 5.9, Tailwind CSS 4, RxJS |
| Backend | Java 21, Spring Boot 4, Spring Security, Spring Data JPA, Jakarta Validation |
| Seguridad | JWT, tokens de renovación con rotación, BCrypt |
| Base de datos | MySQL 8 |

## 📁 Estructura del frontend

```text
src/app/
├── core/          # guards, interceptores y servicios de acceso a la API
├── shared/        # componentes reutilizables y modelos
├── features/      # una carpeta por pantalla: dashboard, clients, installations,
│                  # technicians, incidents, users, profile, configuration, login
└── routes/        # definición de rutas
```

## 🚀 Puesta en marcha

### Requisitos

- Node.js y npm
- La API [fiberdeskapi](https://github.com/ortizmoldef/fiberdeskapi) en marcha (por defecto en `http://localhost:8080`)

### Pasos

```bash
git clone https://github.com/ortizmoldef/fiberdesk.git
cd fiberdesk
npm install
npm start
```

Abre `http://localhost:4200` en el navegador.

La URL de la API se configura en `src/environments/environment.ts`.

## 🗺️ Próximas mejoras

- [ ] Pruebas automatizadas de autenticación, permisos y aislamiento entre empresas.
- [ ] Demo online con datos de ejemplo.
- [ ] Limitar los intentos de inicio de sesión.
- [ ] Partes de trabajo desde el móvil: fotos, firma del cliente y PDF.
- [ ] Configuración de producción y despliegue.

## 👨‍💻 Autor

**Fernando Ortiz Molde** — Desarrollador full stack (Java · Spring Boot · Angular)

- GitHub: [@ortizmoldef](https://github.com/ortizmoldef)
- LinkedIn: [Fernando Ortiz Molde](https://www.linkedin.com/in/fernando-ortiz-molde-25b9b7177/)
- Email: [ortizmoldef@gmail.com](mailto:ortizmoldef@gmail.com)
