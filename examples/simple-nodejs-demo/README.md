**English** | [Русский](README.ru.md)

# Simple Node.js Demo

This example demonstrates a basic Node.js CLI application that uses
the `@rci-tools/core`, `@rci-tools/adapter-axios`, and `@rci-tools/interfaces` packages
to interact with the RCI API. It shows how to:

- authenticate using username and password
- execute a single RCI query
- execute multiple RCI queries in a single HTTP request
- create a temporary `GigabitEthernet0/Vlan<N>` interface after confirmation, read its description and MTU back, then delete it
- manage "background processes" (like `tools ping` and `components list`)

## Prerequisites

- Node.js (LTS version >= 22 recommended)
- pnpm package manager
- A Keenetic/Netcraze device accessible on your network

## Setup

1. **Navigate to the project directory:**
   ```bash
   cd examples/simple-nodejs-demo
   ```

2. **Install dependencies:**
   ```bash
   pnpm install
   ```

## Running the Application

Run the demo:

```bash
pnpm dev
```

The application will prompt you for:
- Device IPv4 address (default: `192.168.1.1`)
- Username (default: `admin`)
- Password

After authentication, it will execute example queries, ask before creating a temporary VLAN interface under
`GigabitEthernet0` (using the first free ID from 4000 to 4093), and delete that interface at the end. It will also
demonstrate regular RCI requests and background processes.

To run only the VLAN demo, skipping the other queries:

```bash
pnpm dev:vlan
```

The demo imports `@rci-tools/interfaces` from its build output, so run `pnpm build:packages` in the repository root
after changing the packages.

