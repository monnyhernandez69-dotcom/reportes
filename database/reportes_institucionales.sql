-- ====================================================================
-- Sistema de Reportes Institucionales
-- Base de datos: reportes_institucionales (MySQL 8 / MariaDB 10.4+)
--
-- Importación en phpMyAdmin: pestaña «Importar» -> seleccione este archivo
-- -> Continuar. El script crea la base si no existe y reemplaza sus tablas.
-- Desde consola:  mysql -u root -P 3306 < reportes_institucionales.sql
--
-- Contenido: 15 tablas (más «migrations» de CodeIgniter) con 25 claves foráneas (incluida la FK compuesta
-- reportes(area_id, edificio_id) -> areas(id, edificio_id)), catálogos,
-- roles, permisos, cuentas de demostración (contraseñas con password_hash)
-- y 14 reportes de ejemplo con su historial.
-- Generado a partir de las migraciones y seeders de CodeIgniter 4.
--
-- Cuentas de demostración:
--   admin@demo.local      / Admin2026!    (Administrador)
--   tecnico@demo.local    / Tecnico2026!  (Personal de atención)
--   tecnico2@demo.local   / Tecnico2026!  (Personal de atención)
--   alumno@demo.local     / Usuario2026!  (Reportante - alumno)
--   docente@demo.local    / Usuario2026!  (Reportante - docente)
--   trabajador@demo.local / Usuario2026!  (Reportante - trabajador)
-- ====================================================================

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;

CREATE DATABASE /*!32312 IF NOT EXISTS*/ `reportes_institucionales` /*!40100 DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci */;

USE `reportes_institucionales`;
DROP TABLE IF EXISTS `areas`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `areas` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `edificio_id` int(10) unsigned NOT NULL,
  `nombre` varchar(100) NOT NULL,
  `descripcion` varchar(255) DEFAULT NULL,
  `activo` tinyint(1) NOT NULL DEFAULT 1,
  `created_at` datetime DEFAULT NULL,
  `updated_at` datetime DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_areas_edificio_nombre` (`edificio_id`,`nombre`),
  UNIQUE KEY `uq_areas_id_edificio` (`id`,`edificio_id`),
  CONSTRAINT `fk_areas_edificio` FOREIGN KEY (`edificio_id`) REFERENCES `edificios` (`id`) ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=18 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

LOCK TABLES `areas` WRITE;
/*!40000 ALTER TABLE `areas` DISABLE KEYS */;
INSERT INTO `areas` (`id`, `edificio_id`, `nombre`, `descripcion`, `activo`, `created_at`, `updated_at`) VALUES (1,1,'Aula A-101',NULL,1,'2026-12-06 16:12:34','2026-12-06 16:12:34');
INSERT INTO `areas` (`id`, `edificio_id`, `nombre`, `descripcion`, `activo`, `created_at`, `updated_at`) VALUES (2,1,'Aula A-102',NULL,1,'2026-12-06 16:12:34','2026-12-06 16:12:34');
INSERT INTO `areas` (`id`, `edificio_id`, `nombre`, `descripcion`, `activo`, `created_at`, `updated_at`) VALUES (3,1,'Aula A-201',NULL,1,'2026-12-06 16:12:34','2026-12-06 16:12:34');
INSERT INTO `areas` (`id`, `edificio_id`, `nombre`, `descripcion`, `activo`, `created_at`, `updated_at`) VALUES (4,1,'Sanitarios planta baja',NULL,1,'2026-12-06 16:12:34','2026-12-06 16:12:34');
INSERT INTO `areas` (`id`, `edificio_id`, `nombre`, `descripcion`, `activo`, `created_at`, `updated_at`) VALUES (5,2,'Laboratorio de Cómputo 1',NULL,1,'2026-12-06 16:12:34','2026-12-06 16:12:34');
INSERT INTO `areas` (`id`, `edificio_id`, `nombre`, `descripcion`, `activo`, `created_at`, `updated_at`) VALUES (6,2,'Laboratorio de Cómputo 2',NULL,1,'2026-12-06 16:12:34','2026-12-06 16:12:34');
INSERT INTO `areas` (`id`, `edificio_id`, `nombre`, `descripcion`, `activo`, `created_at`, `updated_at`) VALUES (7,2,'Laboratorio de Redes',NULL,1,'2026-12-06 16:12:34','2026-12-06 16:12:34');
INSERT INTO `areas` (`id`, `edificio_id`, `nombre`, `descripcion`, `activo`, `created_at`, `updated_at`) VALUES (8,2,'Laboratorio de Química',NULL,1,'2026-12-06 16:12:34','2026-12-06 16:12:34');
INSERT INTO `areas` (`id`, `edificio_id`, `nombre`, `descripcion`, `activo`, `created_at`, `updated_at`) VALUES (9,3,'Servicios Escolares',NULL,1,'2026-12-06 16:12:34','2026-12-06 16:12:34');
INSERT INTO `areas` (`id`, `edificio_id`, `nombre`, `descripcion`, `activo`, `created_at`, `updated_at`) VALUES (10,3,'Dirección',NULL,1,'2026-12-06 16:12:34','2026-12-06 16:12:34');
INSERT INTO `areas` (`id`, `edificio_id`, `nombre`, `descripcion`, `activo`, `created_at`, `updated_at`) VALUES (11,3,'Recursos Humanos',NULL,1,'2026-12-06 16:12:34','2026-12-06 16:12:34');
INSERT INTO `areas` (`id`, `edificio_id`, `nombre`, `descripcion`, `activo`, `created_at`, `updated_at`) VALUES (12,3,'Sala de juntas',NULL,1,'2026-12-06 16:12:34','2026-12-06 16:12:34');
INSERT INTO `areas` (`id`, `edificio_id`, `nombre`, `descripcion`, `activo`, `created_at`, `updated_at`) VALUES (13,4,'Sala de lectura',NULL,1,'2026-12-06 16:12:34','2026-12-06 16:12:34');
INSERT INTO `areas` (`id`, `edificio_id`, `nombre`, `descripcion`, `activo`, `created_at`, `updated_at`) VALUES (14,4,'Cubículos de estudio',NULL,1,'2026-12-06 16:12:34','2026-12-06 16:12:34');
INSERT INTO `areas` (`id`, `edificio_id`, `nombre`, `descripcion`, `activo`, `created_at`, `updated_at`) VALUES (15,4,'Mostrador de préstamo',NULL,1,'2026-12-06 16:12:34','2026-12-06 16:12:34');
INSERT INTO `areas` (`id`, `edificio_id`, `nombre`, `descripcion`, `activo`, `created_at`, `updated_at`) VALUES (16,5,'Comedor',NULL,1,'2026-12-06 16:12:34','2026-12-06 16:12:34');
INSERT INTO `areas` (`id`, `edificio_id`, `nombre`, `descripcion`, `activo`, `created_at`, `updated_at`) VALUES (17,5,'Cocina',NULL,1,'2026-12-06 16:12:34','2026-12-06 16:12:34');
/*!40000 ALTER TABLE `areas` ENABLE KEYS */;
UNLOCK TABLES;
DROP TABLE IF EXISTS `asignaciones`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `asignaciones` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `reporte_id` int(10) unsigned NOT NULL,
  `tecnico_id` int(10) unsigned NOT NULL,
  `asignado_por` int(10) unsigned NOT NULL,
  `activa` tinyint(1) NOT NULL DEFAULT 1,
  `notas` varchar(255) DEFAULT NULL,
  `created_at` datetime NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `fk_asignaciones_reporte` (`reporte_id`),
  KEY `fk_asignaciones_asignador` (`asignado_por`),
  KEY `tecnico_id_activa` (`tecnico_id`,`activa`),
  CONSTRAINT `fk_asignaciones_asignador` FOREIGN KEY (`asignado_por`) REFERENCES `usuarios` (`id`) ON UPDATE CASCADE,
  CONSTRAINT `fk_asignaciones_reporte` FOREIGN KEY (`reporte_id`) REFERENCES `reportes` (`id`) ON UPDATE CASCADE,
  CONSTRAINT `fk_asignaciones_tecnico` FOREIGN KEY (`tecnico_id`) REFERENCES `usuarios` (`id`) ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=12 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

LOCK TABLES `asignaciones` WRITE;
/*!40000 ALTER TABLE `asignaciones` DISABLE KEYS */;
INSERT INTO `asignaciones` (`id`, `reporte_id`, `tecnico_id`, `asignado_por`, `activa`, `notas`, `created_at`) VALUES (1,1,2,1,1,NULL,'2026-07-09 12:15:00');
INSERT INTO `asignaciones` (`id`, `reporte_id`, `tecnico_id`, `asignado_por`, `activa`, `notas`, `created_at`) VALUES (2,2,3,1,1,NULL,'2026-07-27 12:15:00');
INSERT INTO `asignaciones` (`id`, `reporte_id`, `tecnico_id`, `asignado_por`, `activa`, `notas`, `created_at`) VALUES (3,3,2,1,1,NULL,'2026-08-10 12:15:00');
INSERT INTO `asignaciones` (`id`, `reporte_id`, `tecnico_id`, `asignado_por`, `activa`, `notas`, `created_at`) VALUES (4,4,3,1,1,NULL,'2026-09-02 12:15:00');
INSERT INTO `asignaciones` (`id`, `reporte_id`, `tecnico_id`, `asignado_por`, `activa`, `notas`, `created_at`) VALUES (5,5,3,1,1,NULL,'2026-09-17 12:15:00');
INSERT INTO `asignaciones` (`id`, `reporte_id`, `tecnico_id`, `asignado_por`, `activa`, `notas`, `created_at`) VALUES (6,6,2,1,1,NULL,'2026-10-06 12:15:00');
INSERT INTO `asignaciones` (`id`, `reporte_id`, `tecnico_id`, `asignado_por`, `activa`, `notas`, `created_at`) VALUES (7,7,2,1,1,NULL,'2026-10-22 12:15:00');
INSERT INTO `asignaciones` (`id`, `reporte_id`, `tecnico_id`, `asignado_por`, `activa`, `notas`, `created_at`) VALUES (8,8,2,1,1,NULL,'2026-11-06 12:15:00');
INSERT INTO `asignaciones` (`id`, `reporte_id`, `tecnico_id`, `asignado_por`, `activa`, `notas`, `created_at`) VALUES (9,9,3,1,1,NULL,'2026-11-15 12:15:00');
INSERT INTO `asignaciones` (`id`, `reporte_id`, `tecnico_id`, `asignado_por`, `activa`, `notas`, `created_at`) VALUES (10,11,2,1,1,NULL,'2026-11-24 12:15:00');
INSERT INTO `asignaciones` (`id`, `reporte_id`, `tecnico_id`, `asignado_por`, `activa`, `notas`, `created_at`) VALUES (11,13,3,1,1,NULL,'2026-12-03 12:15:00');
/*!40000 ALTER TABLE `asignaciones` ENABLE KEYS */;
UNLOCK TABLES;
DROP TABLE IF EXISTS `categorias`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `categorias` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `nombre` varchar(80) NOT NULL,
  `descripcion` varchar(255) DEFAULT NULL,
  `activo` tinyint(1) NOT NULL DEFAULT 1,
  `created_at` datetime DEFAULT NULL,
  `updated_at` datetime DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `nombre` (`nombre`)
) ENGINE=InnoDB AUTO_INCREMENT=9 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

LOCK TABLES `categorias` WRITE;
/*!40000 ALTER TABLE `categorias` DISABLE KEYS */;
INSERT INTO `categorias` (`id`, `nombre`, `descripcion`, `activo`, `created_at`, `updated_at`) VALUES (1,'Equipo de cómputo','Computadoras, monitores, teclados e impresoras',1,'2026-12-06 16:12:34','2026-12-06 16:12:34');
INSERT INTO `categorias` (`id`, `nombre`, `descripcion`, `activo`, `created_at`, `updated_at`) VALUES (2,'Red e internet','Conexión inalámbrica, cableado y acceso a internet',1,'2026-12-06 16:12:34','2026-12-06 16:12:34');
INSERT INTO `categorias` (`id`, `nombre`, `descripcion`, `activo`, `created_at`, `updated_at`) VALUES (3,'Eléctrico','Contactos, iluminación y tableros',1,'2026-12-06 16:12:34','2026-12-06 16:12:34');
INSERT INTO `categorias` (`id`, `nombre`, `descripcion`, `activo`, `created_at`, `updated_at`) VALUES (4,'Plomería','Fugas, sanitarios y lavabos',1,'2026-12-06 16:12:34','2026-12-06 16:12:34');
INSERT INTO `categorias` (`id`, `nombre`, `descripcion`, `activo`, `created_at`, `updated_at`) VALUES (5,'Mobiliario','Sillas, mesas, pizarrones y puertas',1,'2026-12-06 16:12:34','2026-12-06 16:12:34');
INSERT INTO `categorias` (`id`, `nombre`, `descripcion`, `activo`, `created_at`, `updated_at`) VALUES (6,'Climatización','Aire acondicionado y ventilación',1,'2026-12-06 16:12:34','2026-12-06 16:12:34');
INSERT INTO `categorias` (`id`, `nombre`, `descripcion`, `activo`, `created_at`, `updated_at`) VALUES (7,'Audiovisual','Proyectores, pantallas y bocinas',1,'2026-12-06 16:12:34','2026-12-06 16:12:34');
INSERT INTO `categorias` (`id`, `nombre`, `descripcion`, `activo`, `created_at`, `updated_at`) VALUES (8,'Jardinería','Áreas verdes y poda (sin reportes: puede eliminarse)',1,'2026-12-06 16:12:34','2026-12-06 16:12:34');
/*!40000 ALTER TABLE `categorias` ENABLE KEYS */;
UNLOCK TABLES;
DROP TABLE IF EXISTS `comentarios`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `comentarios` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `reporte_id` int(10) unsigned NOT NULL,
  `usuario_id` int(10) unsigned NOT NULL,
  `comentario` text NOT NULL,
  `created_at` datetime NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `fk_comentarios_reporte` (`reporte_id`),
  KEY `fk_comentarios_usuario` (`usuario_id`),
  CONSTRAINT `fk_comentarios_reporte` FOREIGN KEY (`reporte_id`) REFERENCES `reportes` (`id`) ON UPDATE CASCADE,
  CONSTRAINT `fk_comentarios_usuario` FOREIGN KEY (`usuario_id`) REFERENCES `usuarios` (`id`) ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

LOCK TABLES `comentarios` WRITE;
/*!40000 ALTER TABLE `comentarios` DISABLE KEYS */;
INSERT INTO `comentarios` (`id`, `reporte_id`, `usuario_id`, `comentario`, `created_at`) VALUES (1,8,4,'La falla es más frecuente por la tarde.','2026-11-07 16:00:00');
/*!40000 ALTER TABLE `comentarios` ENABLE KEYS */;
UNLOCK TABLES;
DROP TABLE IF EXISTS `edificios`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `edificios` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `clave` varchar(20) NOT NULL,
  `nombre` varchar(100) NOT NULL,
  `descripcion` varchar(255) DEFAULT NULL,
  `activo` tinyint(1) NOT NULL DEFAULT 1,
  `created_at` datetime DEFAULT NULL,
  `updated_at` datetime DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `clave` (`clave`)
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

LOCK TABLES `edificios` WRITE;
/*!40000 ALTER TABLE `edificios` DISABLE KEYS */;
INSERT INTO `edificios` (`id`, `clave`, `nombre`, `descripcion`, `activo`, `created_at`, `updated_at`) VALUES (1,'A','Edificio A - Aulas','Aulas de licenciatura',1,'2026-12-06 16:12:34','2026-12-06 16:12:34');
INSERT INTO `edificios` (`id`, `clave`, `nombre`, `descripcion`, `activo`, `created_at`, `updated_at`) VALUES (2,'B','Edificio B - Laboratorios','Laboratorios de cómputo y ciencias',1,'2026-12-06 16:12:34','2026-12-06 16:12:34');
INSERT INTO `edificios` (`id`, `clave`, `nombre`, `descripcion`, `activo`, `created_at`, `updated_at`) VALUES (3,'C','Edificio C - Administración','Oficinas administrativas',1,'2026-12-06 16:12:34','2026-12-06 16:12:34');
INSERT INTO `edificios` (`id`, `clave`, `nombre`, `descripcion`, `activo`, `created_at`, `updated_at`) VALUES (4,'BIB','Biblioteca','Biblioteca central',1,'2026-12-06 16:12:34','2026-12-06 16:12:34');
INSERT INTO `edificios` (`id`, `clave`, `nombre`, `descripcion`, `activo`, `created_at`, `updated_at`) VALUES (5,'CAF','Cafetería','Cafetería y áreas comunes',1,'2026-12-06 16:12:34','2026-12-06 16:12:34');
/*!40000 ALTER TABLE `edificios` ENABLE KEYS */;
UNLOCK TABLES;
DROP TABLE IF EXISTS `estados`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `estados` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `clave` varchar(30) NOT NULL,
  `nombre` varchar(40) NOT NULL,
  `color` varchar(20) NOT NULL DEFAULT 'secondary',
  `orden` tinyint(3) unsigned NOT NULL DEFAULT 1,
  `es_final` tinyint(1) NOT NULL DEFAULT 0,
  `uso_atencion` tinyint(1) NOT NULL DEFAULT 0,
  `activo` tinyint(1) NOT NULL DEFAULT 1,
  `created_at` datetime DEFAULT NULL,
  `updated_at` datetime DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `clave` (`clave`),
  UNIQUE KEY `nombre` (`nombre`)
) ENGINE=InnoDB AUTO_INCREMENT=7 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

LOCK TABLES `estados` WRITE;
/*!40000 ALTER TABLE `estados` DISABLE KEYS */;
INSERT INTO `estados` (`id`, `clave`, `nombre`, `color`, `orden`, `es_final`, `uso_atencion`, `activo`, `created_at`, `updated_at`) VALUES (1,'pendiente','Pendiente','secondary',1,0,0,1,'2026-12-06 16:12:34','2026-12-06 16:12:34');
INSERT INTO `estados` (`id`, `clave`, `nombre`, `color`, `orden`, `es_final`, `uso_atencion`, `activo`, `created_at`, `updated_at`) VALUES (2,'asignado','Asignado','info',2,0,0,1,'2026-12-06 16:12:34','2026-12-06 16:12:34');
INSERT INTO `estados` (`id`, `clave`, `nombre`, `color`, `orden`, `es_final`, `uso_atencion`, `activo`, `created_at`, `updated_at`) VALUES (3,'en_proceso','En proceso','primary',3,0,1,1,'2026-12-06 16:12:34','2026-12-06 16:12:34');
INSERT INTO `estados` (`id`, `clave`, `nombre`, `color`, `orden`, `es_final`, `uso_atencion`, `activo`, `created_at`, `updated_at`) VALUES (4,'en_espera','En espera','warning',4,0,1,1,'2026-12-06 16:12:34','2026-12-06 16:12:34');
INSERT INTO `estados` (`id`, `clave`, `nombre`, `color`, `orden`, `es_final`, `uso_atencion`, `activo`, `created_at`, `updated_at`) VALUES (5,'solucionado','Solucionado','success',5,1,1,1,'2026-12-06 16:12:34','2026-12-06 16:12:34');
INSERT INTO `estados` (`id`, `clave`, `nombre`, `color`, `orden`, `es_final`, `uso_atencion`, `activo`, `created_at`, `updated_at`) VALUES (6,'cancelado','Cancelado','danger',6,1,0,1,'2026-12-06 16:12:34','2026-12-06 16:12:34');
/*!40000 ALTER TABLE `estados` ENABLE KEYS */;
UNLOCK TABLES;
DROP TABLE IF EXISTS `evidencias`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `evidencias` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `reporte_id` int(10) unsigned NOT NULL,
  `usuario_id` int(10) unsigned NOT NULL,
  `comentario_id` int(10) unsigned DEFAULT NULL,
  `seguimiento_id` int(10) unsigned DEFAULT NULL,
  `nombre_original` varchar(255) NOT NULL,
  `archivo` varchar(100) NOT NULL,
  `mime` varchar(100) NOT NULL,
  `tamano` int(10) unsigned NOT NULL,
  `created_at` datetime NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `archivo` (`archivo`),
  KEY `fk_evidencias_reporte` (`reporte_id`),
  KEY `fk_evidencias_usuario` (`usuario_id`),
  KEY `fk_evidencias_comentario` (`comentario_id`),
  KEY `fk_evidencias_seguimiento` (`seguimiento_id`),
  CONSTRAINT `fk_evidencias_comentario` FOREIGN KEY (`comentario_id`) REFERENCES `comentarios` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `fk_evidencias_reporte` FOREIGN KEY (`reporte_id`) REFERENCES `reportes` (`id`) ON UPDATE CASCADE,
  CONSTRAINT `fk_evidencias_seguimiento` FOREIGN KEY (`seguimiento_id`) REFERENCES `seguimientos` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `fk_evidencias_usuario` FOREIGN KEY (`usuario_id`) REFERENCES `usuarios` (`id`) ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

LOCK TABLES `evidencias` WRITE;
/*!40000 ALTER TABLE `evidencias` DISABLE KEYS */;
/*!40000 ALTER TABLE `evidencias` ENABLE KEYS */;
UNLOCK TABLES;
DROP TABLE IF EXISTS `historial_estados`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `historial_estados` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `reporte_id` int(10) unsigned NOT NULL,
  `estado_anterior_id` int(10) unsigned DEFAULT NULL,
  `estado_nuevo_id` int(10) unsigned NOT NULL,
  `usuario_id` int(10) unsigned NOT NULL,
  `comentario` varchar(255) DEFAULT NULL,
  `created_at` datetime NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `fk_historial_estado_anterior` (`estado_anterior_id`),
  KEY `fk_historial_estado_nuevo` (`estado_nuevo_id`),
  KEY `fk_historial_usuario` (`usuario_id`),
  KEY `reporte_id_created_at` (`reporte_id`,`created_at`),
  CONSTRAINT `fk_historial_estado_anterior` FOREIGN KEY (`estado_anterior_id`) REFERENCES `estados` (`id`) ON UPDATE CASCADE,
  CONSTRAINT `fk_historial_estado_nuevo` FOREIGN KEY (`estado_nuevo_id`) REFERENCES `estados` (`id`) ON UPDATE CASCADE,
  CONSTRAINT `fk_historial_reporte` FOREIGN KEY (`reporte_id`) REFERENCES `reportes` (`id`) ON UPDATE CASCADE,
  CONSTRAINT `fk_historial_usuario` FOREIGN KEY (`usuario_id`) REFERENCES `usuarios` (`id`) ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=44 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

LOCK TABLES `historial_estados` WRITE;
/*!40000 ALTER TABLE `historial_estados` DISABLE KEYS */;
INSERT INTO `historial_estados` (`id`, `reporte_id`, `estado_anterior_id`, `estado_nuevo_id`, `usuario_id`, `comentario`, `created_at`) VALUES (1,1,NULL,1,5,'Reporte registrado.','2026-07-09 09:15:00');
INSERT INTO `historial_estados` (`id`, `reporte_id`, `estado_anterior_id`, `estado_nuevo_id`, `usuario_id`, `comentario`, `created_at`) VALUES (2,1,1,2,1,'Asignado al personal de atención.','2026-07-09 12:15:00');
INSERT INTO `historial_estados` (`id`, `reporte_id`, `estado_anterior_id`, `estado_nuevo_id`, `usuario_id`, `comentario`, `created_at`) VALUES (3,1,2,3,2,'Se inició la revisión en sitio.','2026-07-09 20:15:00');
INSERT INTO `historial_estados` (`id`, `reporte_id`, `estado_anterior_id`, `estado_nuevo_id`, `usuario_id`, `comentario`, `created_at`) VALUES (4,1,3,5,2,'Se reemplazó la lámpara del proyector.','2026-07-10 09:15:00');
INSERT INTO `historial_estados` (`id`, `reporte_id`, `estado_anterior_id`, `estado_nuevo_id`, `usuario_id`, `comentario`, `created_at`) VALUES (5,2,NULL,1,6,'Reporte registrado.','2026-07-27 09:15:00');
INSERT INTO `historial_estados` (`id`, `reporte_id`, `estado_anterior_id`, `estado_nuevo_id`, `usuario_id`, `comentario`, `created_at`) VALUES (6,2,1,2,1,'Asignado al personal de atención.','2026-07-27 12:15:00');
INSERT INTO `historial_estados` (`id`, `reporte_id`, `estado_anterior_id`, `estado_nuevo_id`, `usuario_id`, `comentario`, `created_at`) VALUES (7,2,2,3,3,'Se inició la revisión en sitio.','2026-07-27 20:15:00');
INSERT INTO `historial_estados` (`id`, `reporte_id`, `estado_anterior_id`, `estado_nuevo_id`, `usuario_id`, `comentario`, `created_at`) VALUES (8,2,3,5,3,'Se cambió el empaque de la llave.','2026-07-28 09:15:00');
INSERT INTO `historial_estados` (`id`, `reporte_id`, `estado_anterior_id`, `estado_nuevo_id`, `usuario_id`, `comentario`, `created_at`) VALUES (9,3,NULL,1,4,'Reporte registrado.','2026-08-10 09:15:00');
INSERT INTO `historial_estados` (`id`, `reporte_id`, `estado_anterior_id`, `estado_nuevo_id`, `usuario_id`, `comentario`, `created_at`) VALUES (10,3,1,2,1,'Asignado al personal de atención.','2026-08-10 12:15:00');
INSERT INTO `historial_estados` (`id`, `reporte_id`, `estado_anterior_id`, `estado_nuevo_id`, `usuario_id`, `comentario`, `created_at`) VALUES (11,3,2,3,2,'Se inició la revisión en sitio.','2026-08-10 20:15:00');
INSERT INTO `historial_estados` (`id`, `reporte_id`, `estado_anterior_id`, `estado_nuevo_id`, `usuario_id`, `comentario`, `created_at`) VALUES (12,3,3,5,2,'Se reinició el switch y se reemplazó un cable de enlace.','2026-08-11 09:15:00');
INSERT INTO `historial_estados` (`id`, `reporte_id`, `estado_anterior_id`, `estado_nuevo_id`, `usuario_id`, `comentario`, `created_at`) VALUES (13,4,NULL,1,5,'Reporte registrado.','2026-09-02 09:15:00');
INSERT INTO `historial_estados` (`id`, `reporte_id`, `estado_anterior_id`, `estado_nuevo_id`, `usuario_id`, `comentario`, `created_at`) VALUES (14,4,1,2,1,'Asignado al personal de atención.','2026-09-02 12:15:00');
INSERT INTO `historial_estados` (`id`, `reporte_id`, `estado_anterior_id`, `estado_nuevo_id`, `usuario_id`, `comentario`, `created_at`) VALUES (15,4,2,3,3,'Se inició la revisión en sitio.','2026-09-02 20:15:00');
INSERT INTO `historial_estados` (`id`, `reporte_id`, `estado_anterior_id`, `estado_nuevo_id`, `usuario_id`, `comentario`, `created_at`) VALUES (16,4,3,5,3,'Se sustituyó el contacto y se revisó el circuito.','2026-09-03 09:15:00');
INSERT INTO `historial_estados` (`id`, `reporte_id`, `estado_anterior_id`, `estado_nuevo_id`, `usuario_id`, `comentario`, `created_at`) VALUES (17,5,NULL,1,4,'Reporte registrado.','2026-09-17 09:15:00');
INSERT INTO `historial_estados` (`id`, `reporte_id`, `estado_anterior_id`, `estado_nuevo_id`, `usuario_id`, `comentario`, `created_at`) VALUES (18,5,1,2,1,'Asignado al personal de atención.','2026-09-17 12:15:00');
INSERT INTO `historial_estados` (`id`, `reporte_id`, `estado_anterior_id`, `estado_nuevo_id`, `usuario_id`, `comentario`, `created_at`) VALUES (19,5,2,5,3,'Se retiró la silla y se repuso con una nueva.','2026-09-17 20:15:00');
INSERT INTO `historial_estados` (`id`, `reporte_id`, `estado_anterior_id`, `estado_nuevo_id`, `usuario_id`, `comentario`, `created_at`) VALUES (20,6,NULL,1,6,'Reporte registrado.','2026-10-06 09:15:00');
INSERT INTO `historial_estados` (`id`, `reporte_id`, `estado_anterior_id`, `estado_nuevo_id`, `usuario_id`, `comentario`, `created_at`) VALUES (21,6,1,2,1,'Asignado al personal de atención.','2026-10-06 12:15:00');
INSERT INTO `historial_estados` (`id`, `reporte_id`, `estado_anterior_id`, `estado_nuevo_id`, `usuario_id`, `comentario`, `created_at`) VALUES (22,6,2,3,2,'Se inició la revisión en sitio.','2026-10-06 20:15:00');
INSERT INTO `historial_estados` (`id`, `reporte_id`, `estado_anterior_id`, `estado_nuevo_id`, `usuario_id`, `comentario`, `created_at`) VALUES (23,6,3,4,2,'Se solicitó refacción de la bomba de condensados.','2026-10-07 09:15:00');
INSERT INTO `historial_estados` (`id`, `reporte_id`, `estado_anterior_id`, `estado_nuevo_id`, `usuario_id`, `comentario`, `created_at`) VALUES (24,7,NULL,1,6,'Reporte registrado.','2026-10-22 09:15:00');
INSERT INTO `historial_estados` (`id`, `reporte_id`, `estado_anterior_id`, `estado_nuevo_id`, `usuario_id`, `comentario`, `created_at`) VALUES (25,7,1,2,1,'Asignado al personal de atención.','2026-10-22 12:15:00');
INSERT INTO `historial_estados` (`id`, `reporte_id`, `estado_anterior_id`, `estado_nuevo_id`, `usuario_id`, `comentario`, `created_at`) VALUES (26,7,2,3,2,'Se inició la revisión en sitio.','2026-10-22 20:15:00');
INSERT INTO `historial_estados` (`id`, `reporte_id`, `estado_anterior_id`, `estado_nuevo_id`, `usuario_id`, `comentario`, `created_at`) VALUES (27,7,3,5,2,'Se limpiaron los rodillos y se ajustó la bandeja.','2026-10-23 09:15:00');
INSERT INTO `historial_estados` (`id`, `reporte_id`, `estado_anterior_id`, `estado_nuevo_id`, `usuario_id`, `comentario`, `created_at`) VALUES (28,8,NULL,1,4,'Reporte registrado.','2026-11-06 09:15:00');
INSERT INTO `historial_estados` (`id`, `reporte_id`, `estado_anterior_id`, `estado_nuevo_id`, `usuario_id`, `comentario`, `created_at`) VALUES (29,8,1,2,1,'Asignado al personal de atención.','2026-11-06 12:15:00');
INSERT INTO `historial_estados` (`id`, `reporte_id`, `estado_anterior_id`, `estado_nuevo_id`, `usuario_id`, `comentario`, `created_at`) VALUES (30,8,2,3,2,'Se inició la revisión en sitio.','2026-11-06 20:15:00');
INSERT INTO `historial_estados` (`id`, `reporte_id`, `estado_anterior_id`, `estado_nuevo_id`, `usuario_id`, `comentario`, `created_at`) VALUES (31,9,NULL,1,5,'Reporte registrado.','2026-11-15 09:15:00');
INSERT INTO `historial_estados` (`id`, `reporte_id`, `estado_anterior_id`, `estado_nuevo_id`, `usuario_id`, `comentario`, `created_at`) VALUES (32,9,1,2,1,'Asignado al personal de atención.','2026-11-15 12:15:00');
INSERT INTO `historial_estados` (`id`, `reporte_id`, `estado_anterior_id`, `estado_nuevo_id`, `usuario_id`, `comentario`, `created_at`) VALUES (33,10,NULL,1,5,'Reporte registrado.','2026-11-17 09:15:00');
INSERT INTO `historial_estados` (`id`, `reporte_id`, `estado_anterior_id`, `estado_nuevo_id`, `usuario_id`, `comentario`, `created_at`) VALUES (34,10,1,6,1,'Reporte duplicado.','2026-11-17 12:15:00');
INSERT INTO `historial_estados` (`id`, `reporte_id`, `estado_anterior_id`, `estado_nuevo_id`, `usuario_id`, `comentario`, `created_at`) VALUES (35,11,NULL,1,4,'Reporte registrado.','2026-11-24 09:15:00');
INSERT INTO `historial_estados` (`id`, `reporte_id`, `estado_anterior_id`, `estado_nuevo_id`, `usuario_id`, `comentario`, `created_at`) VALUES (36,11,1,2,1,'Asignado al personal de atención.','2026-11-24 12:15:00');
INSERT INTO `historial_estados` (`id`, `reporte_id`, `estado_anterior_id`, `estado_nuevo_id`, `usuario_id`, `comentario`, `created_at`) VALUES (37,11,2,3,2,'Se inició la revisión en sitio.','2026-11-24 20:15:00');
INSERT INTO `historial_estados` (`id`, `reporte_id`, `estado_anterior_id`, `estado_nuevo_id`, `usuario_id`, `comentario`, `created_at`) VALUES (38,11,3,5,2,'Se reemplazó el cable VGA dañado.','2026-11-25 09:15:00');
INSERT INTO `historial_estados` (`id`, `reporte_id`, `estado_anterior_id`, `estado_nuevo_id`, `usuario_id`, `comentario`, `created_at`) VALUES (39,12,NULL,1,6,'Reporte registrado.','2026-11-30 09:15:00');
INSERT INTO `historial_estados` (`id`, `reporte_id`, `estado_anterior_id`, `estado_nuevo_id`, `usuario_id`, `comentario`, `created_at`) VALUES (40,13,NULL,1,6,'Reporte registrado.','2026-12-03 09:15:00');
INSERT INTO `historial_estados` (`id`, `reporte_id`, `estado_anterior_id`, `estado_nuevo_id`, `usuario_id`, `comentario`, `created_at`) VALUES (41,13,1,2,1,'Asignado al personal de atención.','2026-12-03 12:15:00');
INSERT INTO `historial_estados` (`id`, `reporte_id`, `estado_anterior_id`, `estado_nuevo_id`, `usuario_id`, `comentario`, `created_at`) VALUES (42,13,2,3,3,'Se inició la revisión en sitio.','2026-12-03 20:15:00');
INSERT INTO `historial_estados` (`id`, `reporte_id`, `estado_anterior_id`, `estado_nuevo_id`, `usuario_id`, `comentario`, `created_at`) VALUES (43,14,NULL,1,4,'Reporte registrado.','2026-12-05 09:15:00');
/*!40000 ALTER TABLE `historial_estados` ENABLE KEYS */;
UNLOCK TABLES;
DROP TABLE IF EXISTS `migrations`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `migrations` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `version` varchar(255) NOT NULL,
  `class` varchar(255) NOT NULL,
  `group` varchar(255) NOT NULL,
  `namespace` varchar(255) NOT NULL,
  `time` int(11) NOT NULL,
  `batch` int(11) unsigned NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=25 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

LOCK TABLES `migrations` WRITE;
/*!40000 ALTER TABLE `migrations` DISABLE KEYS */;
INSERT INTO `migrations` (`id`, `version`, `class`, `group`, `namespace`, `time`, `batch`) VALUES (22,'2026-12-01-000001','App\\Database\\Migrations\\CrearSeguridad','default','App',1796595154,1);
INSERT INTO `migrations` (`id`, `version`, `class`, `group`, `namespace`, `time`, `batch`) VALUES (23,'2026-12-01-000002','App\\Database\\Migrations\\CrearCatalogos','default','App',1796595154,1);
INSERT INTO `migrations` (`id`, `version`, `class`, `group`, `namespace`, `time`, `batch`) VALUES (24,'2026-12-01-000003','App\\Database\\Migrations\\CrearReportes','default','App',1796595154,1);
/*!40000 ALTER TABLE `migrations` ENABLE KEYS */;
UNLOCK TABLES;
DROP TABLE IF EXISTS `permisos`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `permisos` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `clave` varchar(60) NOT NULL,
  `nombre` varchar(120) NOT NULL,
  `modulo` varchar(40) NOT NULL,
  `descripcion` varchar(255) DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `clave` (`clave`)
) ENGINE=InnoDB AUTO_INCREMENT=15 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

LOCK TABLES `permisos` WRITE;
/*!40000 ALTER TABLE `permisos` DISABLE KEYS */;
INSERT INTO `permisos` (`id`, `clave`, `nombre`, `modulo`, `descripcion`) VALUES (1,'reportes.crear','Registrar reportes','Reportes',NULL);
INSERT INTO `permisos` (`id`, `clave`, `nombre`, `modulo`, `descripcion`) VALUES (2,'reportes.ver_propios','Consultar sus propios reportes','Reportes',NULL);
INSERT INTO `permisos` (`id`, `clave`, `nombre`, `modulo`, `descripcion`) VALUES (3,'reportes.comentar','Comentar y adjuntar evidencias','Reportes',NULL);
INSERT INTO `permisos` (`id`, `clave`, `nombre`, `modulo`, `descripcion`) VALUES (4,'reportes.ver_asignados','Consultar reportes asignados','Atención',NULL);
INSERT INTO `permisos` (`id`, `clave`, `nombre`, `modulo`, `descripcion`) VALUES (5,'seguimientos.registrar','Registrar acciones de seguimiento','Atención',NULL);
INSERT INTO `permisos` (`id`, `clave`, `nombre`, `modulo`, `descripcion`) VALUES (6,'reportes.cambiar_estado','Cambiar el estado de reportes','Atención',NULL);
INSERT INTO `permisos` (`id`, `clave`, `nombre`, `modulo`, `descripcion`) VALUES (7,'reportes.cambiar_prioridad','Cambiar la prioridad de reportes','Atención',NULL);
INSERT INTO `permisos` (`id`, `clave`, `nombre`, `modulo`, `descripcion`) VALUES (8,'reportes.ver_todos','Consultar todos los reportes','Administración',NULL);
INSERT INTO `permisos` (`id`, `clave`, `nombre`, `modulo`, `descripcion`) VALUES (9,'reportes.asignar','Asignar responsables','Administración',NULL);
INSERT INTO `permisos` (`id`, `clave`, `nombre`, `modulo`, `descripcion`) VALUES (10,'dashboard.ver','Ver el dashboard','Administración',NULL);
INSERT INTO `permisos` (`id`, `clave`, `nombre`, `modulo`, `descripcion`) VALUES (11,'informes.ver','Generar y exportar informes','Administración',NULL);
INSERT INTO `permisos` (`id`, `clave`, `nombre`, `modulo`, `descripcion`) VALUES (12,'usuarios.gestionar','Gestionar usuarios','Administración',NULL);
INSERT INTO `permisos` (`id`, `clave`, `nombre`, `modulo`, `descripcion`) VALUES (13,'roles.gestionar','Gestionar roles y permisos','Administración',NULL);
INSERT INTO `permisos` (`id`, `clave`, `nombre`, `modulo`, `descripcion`) VALUES (14,'catalogos.gestionar','Gestionar catálogos','Administración',NULL);
/*!40000 ALTER TABLE `permisos` ENABLE KEYS */;
UNLOCK TABLES;
DROP TABLE IF EXISTS `prioridades`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `prioridades` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `nombre` varchar(40) NOT NULL,
  `nivel` tinyint(3) unsigned NOT NULL DEFAULT 1,
  `color` varchar(20) NOT NULL DEFAULT 'secondary',
  `activo` tinyint(1) NOT NULL DEFAULT 1,
  `created_at` datetime DEFAULT NULL,
  `updated_at` datetime DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `nombre` (`nombre`)
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

LOCK TABLES `prioridades` WRITE;
/*!40000 ALTER TABLE `prioridades` DISABLE KEYS */;
INSERT INTO `prioridades` (`id`, `nombre`, `nivel`, `color`, `activo`, `created_at`, `updated_at`) VALUES (1,'Baja',1,'secondary',1,'2026-12-06 16:12:34','2026-12-06 16:12:34');
INSERT INTO `prioridades` (`id`, `nombre`, `nivel`, `color`, `activo`, `created_at`, `updated_at`) VALUES (2,'Media',2,'info',1,'2026-12-06 16:12:34','2026-12-06 16:12:34');
INSERT INTO `prioridades` (`id`, `nombre`, `nivel`, `color`, `activo`, `created_at`, `updated_at`) VALUES (3,'Alta',3,'warning',1,'2026-12-06 16:12:34','2026-12-06 16:12:34');
INSERT INTO `prioridades` (`id`, `nombre`, `nivel`, `color`, `activo`, `created_at`, `updated_at`) VALUES (4,'Urgente',4,'danger',1,'2026-12-06 16:12:34','2026-12-06 16:12:34');
/*!40000 ALTER TABLE `prioridades` ENABLE KEYS */;
UNLOCK TABLES;
DROP TABLE IF EXISTS `reportes`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `reportes` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `folio` varchar(20) NOT NULL,
  `usuario_id` int(10) unsigned NOT NULL,
  `edificio_id` int(10) unsigned NOT NULL,
  `area_id` int(10) unsigned NOT NULL,
  `categoria_id` int(10) unsigned NOT NULL,
  `prioridad_id` int(10) unsigned NOT NULL,
  `estado_id` int(10) unsigned NOT NULL,
  `titulo` varchar(150) NOT NULL,
  `descripcion` text NOT NULL,
  `fecha_solucion` datetime DEFAULT NULL,
  `created_at` datetime DEFAULT NULL,
  `updated_at` datetime DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `folio` (`folio`),
  KEY `fk_reportes_usuario` (`usuario_id`),
  KEY `fk_reportes_edificio` (`edificio_id`),
  KEY `fk_reportes_area_edificio` (`area_id`,`edificio_id`),
  KEY `fk_reportes_categoria` (`categoria_id`),
  KEY `fk_reportes_prioridad` (`prioridad_id`),
  KEY `estado_id` (`estado_id`),
  KEY `created_at` (`created_at`),
  CONSTRAINT `fk_reportes_area_edificio` FOREIGN KEY (`area_id`, `edificio_id`) REFERENCES `areas` (`id`, `edificio_id`) ON UPDATE CASCADE,
  CONSTRAINT `fk_reportes_categoria` FOREIGN KEY (`categoria_id`) REFERENCES `categorias` (`id`) ON UPDATE CASCADE,
  CONSTRAINT `fk_reportes_edificio` FOREIGN KEY (`edificio_id`) REFERENCES `edificios` (`id`) ON UPDATE CASCADE,
  CONSTRAINT `fk_reportes_estado` FOREIGN KEY (`estado_id`) REFERENCES `estados` (`id`) ON UPDATE CASCADE,
  CONSTRAINT `fk_reportes_prioridad` FOREIGN KEY (`prioridad_id`) REFERENCES `prioridades` (`id`) ON UPDATE CASCADE,
  CONSTRAINT `fk_reportes_usuario` FOREIGN KEY (`usuario_id`) REFERENCES `usuarios` (`id`) ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=15 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

LOCK TABLES `reportes` WRITE;
/*!40000 ALTER TABLE `reportes` DISABLE KEYS */;
INSERT INTO `reportes` (`id`, `folio`, `usuario_id`, `edificio_id`, `area_id`, `categoria_id`, `prioridad_id`, `estado_id`, `titulo`, `descripcion`, `fecha_solucion`, `created_at`, `updated_at`) VALUES (1,'REP-2026-00001',5,1,1,7,3,5,'Proyector no enciende','El proyector del aula no enciende; el foco indicador parpadea en rojo.','2026-07-10 09:15:00','2026-07-09 09:15:00','2026-07-10 09:15:00');
INSERT INTO `reportes` (`id`, `folio`, `usuario_id`, `edificio_id`, `area_id`, `categoria_id`, `prioridad_id`, `estado_id`, `titulo`, `descripcion`, `fecha_solucion`, `created_at`, `updated_at`) VALUES (2,'REP-2026-00002',6,1,4,4,2,5,'Fuga en lavabo','El lavabo del sanitario de hombres tiene una fuga constante.','2026-07-28 09:15:00','2026-07-27 09:15:00','2026-07-28 09:15:00');
INSERT INTO `reportes` (`id`, `folio`, `usuario_id`, `edificio_id`, `area_id`, `categoria_id`, `prioridad_id`, `estado_id`, `titulo`, `descripcion`, `fecha_solucion`, `created_at`, `updated_at`) VALUES (3,'REP-2026-00003',4,2,7,2,4,5,'Sin internet en laboratorio','Ninguna computadora del laboratorio tiene acceso a internet.','2026-08-11 09:15:00','2026-08-10 09:15:00','2026-08-11 09:15:00');
INSERT INTO `reportes` (`id`, `folio`, `usuario_id`, `edificio_id`, `area_id`, `categoria_id`, `prioridad_id`, `estado_id`, `titulo`, `descripcion`, `fecha_solucion`, `created_at`, `updated_at`) VALUES (4,'REP-2026-00004',5,2,8,3,3,5,'Contacto eléctrico quemado','El contacto junto al escritorio del docente está quemado.','2026-09-03 09:15:00','2026-09-02 09:15:00','2026-09-03 09:15:00');
INSERT INTO `reportes` (`id`, `folio`, `usuario_id`, `edificio_id`, `area_id`, `categoria_id`, `prioridad_id`, `estado_id`, `titulo`, `descripcion`, `fecha_solucion`, `created_at`, `updated_at`) VALUES (5,'REP-2026-00005',4,4,13,5,1,5,'Silla rota en sala de lectura','Una silla tiene la pata rota y es peligrosa.','2026-09-17 20:15:00','2026-09-17 09:15:00','2026-09-17 20:15:00');
INSERT INTO `reportes` (`id`, `folio`, `usuario_id`, `edificio_id`, `area_id`, `categoria_id`, `prioridad_id`, `estado_id`, `titulo`, `descripcion`, `fecha_solucion`, `created_at`, `updated_at`) VALUES (6,'REP-2026-00006',6,3,9,6,2,4,'Aire acondicionado gotea','El equipo de aire acondicionado gotea sobre el escritorio.',NULL,'2026-10-06 09:15:00','2026-10-07 09:15:00');
INSERT INTO `reportes` (`id`, `folio`, `usuario_id`, `edificio_id`, `area_id`, `categoria_id`, `prioridad_id`, `estado_id`, `titulo`, `descripcion`, `fecha_solucion`, `created_at`, `updated_at`) VALUES (7,'REP-2026-00007',6,3,11,1,2,5,'Impresora atasca papel','La impresora de la oficina atasca cada hoja.','2026-10-23 09:15:00','2026-10-22 09:15:00','2026-10-23 09:15:00');
INSERT INTO `reportes` (`id`, `folio`, `usuario_id`, `edificio_id`, `area_id`, `categoria_id`, `prioridad_id`, `estado_id`, `titulo`, `descripcion`, `fecha_solucion`, `created_at`, `updated_at`) VALUES (8,'REP-2026-00008',4,4,14,2,3,3,'Wi-Fi intermitente','La red inalámbrica se desconecta cada pocos minutos.',NULL,'2026-11-06 09:15:00','2026-11-06 20:15:00');
INSERT INTO `reportes` (`id`, `folio`, `usuario_id`, `edificio_id`, `area_id`, `categoria_id`, `prioridad_id`, `estado_id`, `titulo`, `descripcion`, `fecha_solucion`, `created_at`, `updated_at`) VALUES (9,'REP-2026-00009',5,1,3,3,1,2,'Lámpara fundida','Dos lámparas del pasillo frente al aula están fundidas.',NULL,'2026-11-15 09:15:00','2026-11-15 12:15:00');
INSERT INTO `reportes` (`id`, `folio`, `usuario_id`, `edificio_id`, `area_id`, `categoria_id`, `prioridad_id`, `estado_id`, `titulo`, `descripcion`, `fecha_solucion`, `created_at`, `updated_at`) VALUES (10,'REP-2026-00010',5,1,1,7,1,6,'Reporte duplicado de proyector','Mismo problema del proyector ya reportado.',NULL,'2026-11-17 09:15:00','2026-11-17 12:15:00');
INSERT INTO `reportes` (`id`, `folio`, `usuario_id`, `edificio_id`, `area_id`, `categoria_id`, `prioridad_id`, `estado_id`, `titulo`, `descripcion`, `fecha_solucion`, `created_at`, `updated_at`) VALUES (11,'REP-2026-00011',4,2,5,1,2,5,'Monitor sin señal','El monitor del equipo 14 no muestra imagen.','2026-11-25 09:15:00','2026-11-24 09:15:00','2026-11-25 09:15:00');
INSERT INTO `reportes` (`id`, `folio`, `usuario_id`, `edificio_id`, `area_id`, `categoria_id`, `prioridad_id`, `estado_id`, `titulo`, `descripcion`, `fecha_solucion`, `created_at`, `updated_at`) VALUES (12,'REP-2026-00012',6,3,12,5,1,1,'Puerta no cierra','La puerta de la sala de juntas no cierra correctamente.',NULL,'2026-11-30 09:15:00','2026-11-30 09:15:00');
INSERT INTO `reportes` (`id`, `folio`, `usuario_id`, `edificio_id`, `area_id`, `categoria_id`, `prioridad_id`, `estado_id`, `titulo`, `descripcion`, `fecha_solucion`, `created_at`, `updated_at`) VALUES (13,'REP-2026-00013',6,5,17,4,4,3,'Fuga de gas en cocina','Se percibe olor a gas cerca de la estufa.',NULL,'2026-12-03 09:15:00','2026-12-03 20:15:00');
INSERT INTO `reportes` (`id`, `folio`, `usuario_id`, `edificio_id`, `area_id`, `categoria_id`, `prioridad_id`, `estado_id`, `titulo`, `descripcion`, `fecha_solucion`, `created_at`, `updated_at`) VALUES (14,'REP-2026-00014',4,2,6,1,1,1,'Teclado con teclas faltantes','El teclado del equipo 7 no tiene varias teclas.',NULL,'2026-12-05 09:15:00','2026-12-05 09:15:00');
/*!40000 ALTER TABLE `reportes` ENABLE KEYS */;
UNLOCK TABLES;
DROP TABLE IF EXISTS `rol_permiso`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `rol_permiso` (
  `rol_id` int(10) unsigned NOT NULL,
  `permiso_id` int(10) unsigned NOT NULL,
  PRIMARY KEY (`rol_id`,`permiso_id`),
  KEY `fk_rol_permiso_permiso` (`permiso_id`),
  CONSTRAINT `fk_rol_permiso_permiso` FOREIGN KEY (`permiso_id`) REFERENCES `permisos` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_rol_permiso_rol` FOREIGN KEY (`rol_id`) REFERENCES `roles` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

LOCK TABLES `rol_permiso` WRITE;
/*!40000 ALTER TABLE `rol_permiso` DISABLE KEYS */;
INSERT INTO `rol_permiso` (`rol_id`, `permiso_id`) VALUES (1,3);
INSERT INTO `rol_permiso` (`rol_id`, `permiso_id`) VALUES (1,6);
INSERT INTO `rol_permiso` (`rol_id`, `permiso_id`) VALUES (1,7);
INSERT INTO `rol_permiso` (`rol_id`, `permiso_id`) VALUES (1,8);
INSERT INTO `rol_permiso` (`rol_id`, `permiso_id`) VALUES (1,9);
INSERT INTO `rol_permiso` (`rol_id`, `permiso_id`) VALUES (1,10);
INSERT INTO `rol_permiso` (`rol_id`, `permiso_id`) VALUES (1,11);
INSERT INTO `rol_permiso` (`rol_id`, `permiso_id`) VALUES (1,12);
INSERT INTO `rol_permiso` (`rol_id`, `permiso_id`) VALUES (1,13);
INSERT INTO `rol_permiso` (`rol_id`, `permiso_id`) VALUES (1,14);
INSERT INTO `rol_permiso` (`rol_id`, `permiso_id`) VALUES (2,3);
INSERT INTO `rol_permiso` (`rol_id`, `permiso_id`) VALUES (2,4);
INSERT INTO `rol_permiso` (`rol_id`, `permiso_id`) VALUES (2,5);
INSERT INTO `rol_permiso` (`rol_id`, `permiso_id`) VALUES (2,6);
INSERT INTO `rol_permiso` (`rol_id`, `permiso_id`) VALUES (2,7);
INSERT INTO `rol_permiso` (`rol_id`, `permiso_id`) VALUES (3,1);
INSERT INTO `rol_permiso` (`rol_id`, `permiso_id`) VALUES (3,2);
INSERT INTO `rol_permiso` (`rol_id`, `permiso_id`) VALUES (3,3);
/*!40000 ALTER TABLE `rol_permiso` ENABLE KEYS */;
UNLOCK TABLES;
DROP TABLE IF EXISTS `roles`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `roles` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `clave` varchar(40) NOT NULL,
  `nombre` varchar(80) NOT NULL,
  `descripcion` varchar(255) DEFAULT NULL,
  `perfil` enum('reportante','atencion','admin') NOT NULL DEFAULT 'reportante',
  `es_sistema` tinyint(1) NOT NULL DEFAULT 0,
  `created_at` datetime DEFAULT NULL,
  `updated_at` datetime DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `clave` (`clave`)
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

LOCK TABLES `roles` WRITE;
/*!40000 ALTER TABLE `roles` DISABLE KEYS */;
INSERT INTO `roles` (`id`, `clave`, `nombre`, `descripcion`, `perfil`, `es_sistema`, `created_at`, `updated_at`) VALUES (1,'admin','Administrador','Administra reportes, usuarios, roles, catálogos e informes.','admin',1,'2026-12-06 16:12:34','2026-12-06 16:12:34');
INSERT INTO `roles` (`id`, `clave`, `nombre`, `descripcion`, `perfil`, `es_sistema`, `created_at`, `updated_at`) VALUES (2,'atencion','Personal de atención','Técnicos y personal que atiende los reportes asignados.','atencion',1,'2026-12-06 16:12:34','2026-12-06 16:12:34');
INSERT INTO `roles` (`id`, `clave`, `nombre`, `descripcion`, `perfil`, `es_sistema`, `created_at`, `updated_at`) VALUES (3,'reportante','Usuario reportante','Alumnos, docentes y trabajadores que reportan fallas.','reportante',1,'2026-12-06 16:12:34','2026-12-06 16:12:34');
/*!40000 ALTER TABLE `roles` ENABLE KEYS */;
UNLOCK TABLES;
DROP TABLE IF EXISTS `seguimientos`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `seguimientos` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `reporte_id` int(10) unsigned NOT NULL,
  `usuario_id` int(10) unsigned NOT NULL,
  `accion` text NOT NULL,
  `minutos` int(10) unsigned DEFAULT NULL,
  `created_at` datetime NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `fk_seguimientos_reporte` (`reporte_id`),
  KEY `fk_seguimientos_usuario` (`usuario_id`),
  CONSTRAINT `fk_seguimientos_reporte` FOREIGN KEY (`reporte_id`) REFERENCES `reportes` (`id`) ON UPDATE CASCADE,
  CONSTRAINT `fk_seguimientos_usuario` FOREIGN KEY (`usuario_id`) REFERENCES `usuarios` (`id`) ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=18 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

LOCK TABLES `seguimientos` WRITE;
/*!40000 ALTER TABLE `seguimientos` DISABLE KEYS */;
INSERT INTO `seguimientos` (`id`, `reporte_id`, `usuario_id`, `accion`, `minutos`, `created_at`) VALUES (1,1,2,'Se inició la revisión en sitio.',45,'2026-07-09 20:15:00');
INSERT INTO `seguimientos` (`id`, `reporte_id`, `usuario_id`, `accion`, `minutos`, `created_at`) VALUES (2,1,2,'Se reemplazó la lámpara del proyector.',60,'2026-07-10 09:15:00');
INSERT INTO `seguimientos` (`id`, `reporte_id`, `usuario_id`, `accion`, `minutos`, `created_at`) VALUES (3,2,3,'Se inició la revisión en sitio.',45,'2026-07-27 20:15:00');
INSERT INTO `seguimientos` (`id`, `reporte_id`, `usuario_id`, `accion`, `minutos`, `created_at`) VALUES (4,2,3,'Se cambió el empaque de la llave.',60,'2026-07-28 09:15:00');
INSERT INTO `seguimientos` (`id`, `reporte_id`, `usuario_id`, `accion`, `minutos`, `created_at`) VALUES (5,3,2,'Se inició la revisión en sitio.',45,'2026-08-10 20:15:00');
INSERT INTO `seguimientos` (`id`, `reporte_id`, `usuario_id`, `accion`, `minutos`, `created_at`) VALUES (6,3,2,'Se reinició el switch y se reemplazó un cable de enlace.',60,'2026-08-11 09:15:00');
INSERT INTO `seguimientos` (`id`, `reporte_id`, `usuario_id`, `accion`, `minutos`, `created_at`) VALUES (7,4,3,'Se inició la revisión en sitio.',45,'2026-09-02 20:15:00');
INSERT INTO `seguimientos` (`id`, `reporte_id`, `usuario_id`, `accion`, `minutos`, `created_at`) VALUES (8,4,3,'Se sustituyó el contacto y se revisó el circuito.',60,'2026-09-03 09:15:00');
INSERT INTO `seguimientos` (`id`, `reporte_id`, `usuario_id`, `accion`, `minutos`, `created_at`) VALUES (9,5,3,'Se retiró la silla y se repuso con una nueva.',45,'2026-09-17 20:15:00');
INSERT INTO `seguimientos` (`id`, `reporte_id`, `usuario_id`, `accion`, `minutos`, `created_at`) VALUES (10,6,2,'Se inició la revisión en sitio.',45,'2026-10-06 20:15:00');
INSERT INTO `seguimientos` (`id`, `reporte_id`, `usuario_id`, `accion`, `minutos`, `created_at`) VALUES (11,6,2,'Se solicitó refacción de la bomba de condensados.',60,'2026-10-07 09:15:00');
INSERT INTO `seguimientos` (`id`, `reporte_id`, `usuario_id`, `accion`, `minutos`, `created_at`) VALUES (12,7,2,'Se inició la revisión en sitio.',45,'2026-10-22 20:15:00');
INSERT INTO `seguimientos` (`id`, `reporte_id`, `usuario_id`, `accion`, `minutos`, `created_at`) VALUES (13,7,2,'Se limpiaron los rodillos y se ajustó la bandeja.',60,'2026-10-23 09:15:00');
INSERT INTO `seguimientos` (`id`, `reporte_id`, `usuario_id`, `accion`, `minutos`, `created_at`) VALUES (14,8,2,'Se inició la revisión en sitio.',45,'2026-11-06 20:15:00');
INSERT INTO `seguimientos` (`id`, `reporte_id`, `usuario_id`, `accion`, `minutos`, `created_at`) VALUES (15,11,2,'Se inició la revisión en sitio.',45,'2026-11-24 20:15:00');
INSERT INTO `seguimientos` (`id`, `reporte_id`, `usuario_id`, `accion`, `minutos`, `created_at`) VALUES (16,11,2,'Se reemplazó el cable VGA dañado.',60,'2026-11-25 09:15:00');
INSERT INTO `seguimientos` (`id`, `reporte_id`, `usuario_id`, `accion`, `minutos`, `created_at`) VALUES (17,13,3,'Se inició la revisión en sitio.',45,'2026-12-03 20:15:00');
/*!40000 ALTER TABLE `seguimientos` ENABLE KEYS */;
UNLOCK TABLES;
DROP TABLE IF EXISTS `usuarios`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `usuarios` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `rol_id` int(10) unsigned NOT NULL,
  `nombre` varchar(80) NOT NULL,
  `apellidos` varchar(120) NOT NULL,
  `email` varchar(150) NOT NULL,
  `password_hash` varchar(255) NOT NULL,
  `tipo` enum('alumno','docente','trabajador','personal') NOT NULL DEFAULT 'alumno',
  `matricula` varchar(30) DEFAULT NULL,
  `telefono` varchar(20) DEFAULT NULL,
  `activo` tinyint(1) NOT NULL DEFAULT 1,
  `ultimo_acceso` datetime DEFAULT NULL,
  `created_at` datetime DEFAULT NULL,
  `updated_at` datetime DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `email` (`email`),
  KEY `rol_id` (`rol_id`),
  CONSTRAINT `fk_usuarios_rol` FOREIGN KEY (`rol_id`) REFERENCES `roles` (`id`) ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=7 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

LOCK TABLES `usuarios` WRITE;
/*!40000 ALTER TABLE `usuarios` DISABLE KEYS */;
INSERT INTO `usuarios` (`id`, `rol_id`, `nombre`, `apellidos`, `email`, `password_hash`, `tipo`, `matricula`, `telefono`, `activo`, `ultimo_acceso`, `created_at`, `updated_at`) VALUES (1,1,'Mariana','López Herrera','admin@demo.local','$2y$12$pLEBHCd17iprXo/45BwCUOXXxax/n3FVcGLRfPIk44M6G/iC.sY9O','personal','ADM-001',NULL,1,NULL,'2026-12-06 16:12:34','2026-12-06 16:12:34');
INSERT INTO `usuarios` (`id`, `rol_id`, `nombre`, `apellidos`, `email`, `password_hash`, `tipo`, `matricula`, `telefono`, `activo`, `ultimo_acceso`, `created_at`, `updated_at`) VALUES (2,2,'Carlos','Méndez Ruiz','tecnico@demo.local','$2y$12$YZqFQa2Po1cXzfR0yH.GQOB1uch5ztUOLcHVdncKWG.b7H4z85VhW','personal','TEC-001',NULL,1,NULL,'2026-12-06 16:12:34','2026-12-06 16:12:34');
INSERT INTO `usuarios` (`id`, `rol_id`, `nombre`, `apellidos`, `email`, `password_hash`, `tipo`, `matricula`, `telefono`, `activo`, `ultimo_acceso`, `created_at`, `updated_at`) VALUES (3,2,'Laura','Ortiz Salas','tecnico2@demo.local','$2y$12$YZqFQa2Po1cXzfR0yH.GQOB1uch5ztUOLcHVdncKWG.b7H4z85VhW','personal','TEC-002',NULL,1,NULL,'2026-12-06 16:12:34','2026-12-06 16:12:34');
INSERT INTO `usuarios` (`id`, `rol_id`, `nombre`, `apellidos`, `email`, `password_hash`, `tipo`, `matricula`, `telefono`, `activo`, `ultimo_acceso`, `created_at`, `updated_at`) VALUES (4,3,'Ana','Torres Vega','alumno@demo.local','$2y$12$PQQ3BkCduGK.yDgHNKAWf.tmg9kM2BzQuy52dNuKnxmmFqwqxzM7m','alumno','22310045',NULL,1,NULL,'2026-12-06 16:12:34','2026-12-06 16:12:34');
INSERT INTO `usuarios` (`id`, `rol_id`, `nombre`, `apellidos`, `email`, `password_hash`, `tipo`, `matricula`, `telefono`, `activo`, `ultimo_acceso`, `created_at`, `updated_at`) VALUES (5,3,'Roberto','García Peña','docente@demo.local','$2y$12$PQQ3BkCduGK.yDgHNKAWf.tmg9kM2BzQuy52dNuKnxmmFqwqxzM7m','docente','DOC-118',NULL,1,NULL,'2026-12-06 16:12:34','2026-12-06 16:12:34');
INSERT INTO `usuarios` (`id`, `rol_id`, `nombre`, `apellidos`, `email`, `password_hash`, `tipo`, `matricula`, `telefono`, `activo`, `ultimo_acceso`, `created_at`, `updated_at`) VALUES (6,3,'Sofía','Ramírez Cruz','trabajador@demo.local','$2y$12$PQQ3BkCduGK.yDgHNKAWf.tmg9kM2BzQuy52dNuKnxmmFqwqxzM7m','trabajador','TRA-052',NULL,1,NULL,'2026-12-06 16:12:34','2026-12-06 16:12:34');
/*!40000 ALTER TABLE `usuarios` ENABLE KEYS */;
UNLOCK TABLES;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

