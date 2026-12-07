# Dioscale

Flutter client for the Dioscale API.

## Backend connection

The app uses the deployed API at
`https://dioscale-project-ats-knl6.vercel.app/api` by default.

To use a local or different backend, pass its reachable API base URL when
launching Flutter:

```shell
flutter run --dart-define=API_BASE_URL=http://192.168.1.10:3000/api
```

Replace `192.168.1.10` with the backend machine's address. The URL must include
the `/api` path.
