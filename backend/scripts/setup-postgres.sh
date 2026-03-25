#!/bin/bash

# PostgreSQL Database Setup Script
# Este script crea la base de datos y el usuario para Sales-AYG

echo "🚀 Iniciando setup de PostgreSQL para Sales-AYG..."

# Variables
DB_NAME="sales-ayg"
DB_USER="postgres"
DB_HOST="localhost"
DB_PORT="5432"

# Colores para output
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m' # No Color

# Función para mostrar errores
error() {
    echo -e "${RED}❌ Error: $1${NC}"
    exit 1
}

# Función para mostrar éxito
success() {
    echo -e "${GREEN}✅ $1${NC}"
}

# Función para mostrar info
info() {
    echo -e "${YELLOW}ℹ️  $1${NC}"
}

# Verificar si PostgreSQL está instalado
echo ""
echo "Verificando instalación de PostgreSQL..."
if ! command -v psql &> /dev/null; then
    error "PostgreSQL no está instalado. Por favor instálalo primero."
fi
success "PostgreSQL encontrado: $(psql --version)"

# Verificar si PostgreSQL está corriendo
echo ""
echo "Verificando si PostgreSQL está corriendo..."
if ! pg_isready -h $DB_HOST -p $DB_PORT > /dev/null 2>&1; then
    error "PostgreSQL no está corriendo en $DB_HOST:$DB_PORT"
fi
success "PostgreSQL está corriendo"

# Crear base de datos si no existe
echo ""
echo "Creando base de datos '$DB_NAME'..."
if psql -h $DB_HOST -U $DB_USER -lqt | cut -d \| -f 1 | grep -qw $DB_NAME; then
    info "Base de datos '$DB_NAME' ya existe"
else
    psql -h $DB_HOST -U $DB_USER -c "CREATE DATABASE \"$DB_NAME\";" || error "No se pudo crear la base de datos"
    success "Base de datos '$DB_NAME' creada"
fi

# Conectar a la base de datos y crear extensiones útiles
echo ""
echo "Instalando extensiones útiles..."
psql -h $DB_HOST -U $DB_USER -d $DB_NAME -c "CREATE EXTENSION IF NOT EXISTS \"uuid-ossp\"" || true
success "Extensión uuid-ossp disponible"

# Mostrar información de conexión
echo ""
echo "=========================================="
echo -e "${GREEN}✅ Setup completado${NC}"
echo "=========================================="
echo ""
echo "Información de conexión:"
echo "  Host:     $DB_HOST"
echo "  Puerto:   $DB_PORT"
echo "  Usuario:  $DB_USER"
echo "  Base de datos: $DB_NAME"
echo ""
echo "Puedes conectarte con:"
echo "  psql -h $DB_HOST -U $DB_USER -d $DB_NAME"
echo ""
echo "Variables .env recomendadas:"
echo "  DATABASE_HOST=localhost"
echo "  DATABASE_PORT=5432"
echo "  DATABASE_USER=postgres"
echo "  DATABASE_PASSWORD=postgres"
echo "  DATABASE_NAME=sales-ayg"
echo ""
