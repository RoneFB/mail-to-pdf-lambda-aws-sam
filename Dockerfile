# Stage 1: Build the TypeScript application
FROM public.ecr.aws/lambda/nodejs:20 AS builder

WORKDIR /usr/app

# Copy package configuration and typescript files
COPY package*.json tsconfig.json ./
COPY src/ ./src/

# Install dependencies (including typescript) and build
RUN npm ci
RUN npm run build

# Stage 2: Final runtime environment
FROM public.ecr.aws/lambda/nodejs:20

# Install system dependencies required by Chromium on Amazon Linux 2023 (dnf)
RUN dnf install -y \
    atk \
    cups-libs \
    gtk3 \
    libXcomposite \
    alsa-lib \
    libXcursor \
    libXdamage \
    libXext \
    libXi \
    libXrandr \
    libXScrnSaver \
    libXtst \
    pango \
    at-spi2-atk \
    libXt \
    xorg-x11-server-Xvfb \
    xorg-x11-xauth \
    dbus-glib \
    dbus-glib-devel \
    nss \
    mesa-libgbm \
    && dnf clean all

# Set target directory
WORKDIR ${LAMBDA_TASK_ROOT}

# Copy package definition and install production dependencies
COPY package*.json ./
RUN npm ci --omit=dev

# Copy compiled code from the builder stage
COPY --from=builder /usr/app/dist ./dist

# Set command to handler
CMD [ "dist/handlers/convert-email.handler" ]
