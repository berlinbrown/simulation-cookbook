# Umbra RPG · Ashenford

A procedural Three.js village at sunset. All scenery, textures and animations are generated locally. No external assets or API keys are needed.

![Opening view of the Veiled Moon tavern](opening.jpg)

## Compile and run

Use Node.js 22.12 or newer and a WebGL 2 browser such as Chrome. Open Terminal and change to the project directory. Adjust the path if you cloned the repository elsewhere.

```sh
cd ~/gitmain5/github/simulation-cookbook/threejs/umbrarpg-demo
```

### 1. Install Node.js

If you need Node.js on macOS and have Homebrew installed, run the following command.

```sh
brew install node
```

Check that Node.js and npm are available.

```sh
node --version
npm --version
```

### 2. Install dependencies

```sh
npm install
```

For a clean install using the exact versions in `package-lock.json`, use `npm ci` instead.

### 3. Start the development server

```sh
npm run dev
```

Open [http://localhost:5173](http://localhost:5173) in Chrome. Vite compiles TypeScript and updates the browser as you edit the source. Press **Ctrl+C** in Terminal to stop the server.

### 4. Compile the production build

```sh
npm run build
```

This runs the TypeScript type checker and bundles the application into `dist/` with Vite.

### 5. Preview the production build

```sh
npm run preview
```

Open [http://localhost:4173](http://localhost:4173). Press **Ctrl+C** to stop the preview. If either server uses a different port, open the URL Vite prints in Terminal.

### Quick start with the temporary Node.js runtime

On the original Apple Silicon Mac, you can skip installation while the temporary runtime and project dependencies are still present. From the project directory, run these commands.

```sh
export PATH=/tmp/node-v22.18.0-darwin-arm64/bin:$PATH
npm run dev
```

The PATH change lasts for the current terminal session. macOS may clear `/tmp`, so use the installation steps above if the runtime is missing.

## Controls

- **Cinematic** follows a roughly one-minute looping camera path. Escape restarts the sequence.
- **Explore** or click the scene to enter the village. Drag to look around, use WASD to walk and hold Shift to run.
- **H** toggles the interface.

Exploration covers the road, bridge and riverbank. Buildings and the distant keep are exterior scenery. Movement uses simple path boundaries, so props and villagers do not block the camera.

## Visual checks

With Vite running on port 5173 and Google Chrome installed, run `node check.mjs`. The script captures [the opening](opening.jpg), [exploration](explore.jpg) and [the elevated view](later.jpg) at 1440 × 900 and reports a short frame-rate sample. The optional URL parameter `?shot=3` offsets the cinematic path by three radians.
