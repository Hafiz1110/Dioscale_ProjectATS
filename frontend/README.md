# Dioscale

Flutter client for the Dioscale API.

## Backend connection

The app uses `http://localhost:3000/api` by default on web and desktop, and
`http://10.0.2.2:3000/api` on the Android emulator. Start the backend on port
`3000` before running the app.

For a physical device or a backend hosted elsewhere, pass the reachable API
base URL when launching Flutter:

```shell
flutter run --dart-define=API_BASE_URL=http://192.168.1.10:3000/api
```

Replace `192.168.1.10` with the backend machine's address. The URL must include
the `/api` path.
