// This file can be replaced during build by using the `fileReplacements` array.
// `ng build --prod` replaces `environment.ts` with `environment.prod.ts`.
// The list of file replacements can be found in `angular.json`.

export const environment = {
  production: false,
  // Development: same-origin path; `ng serve` forwards /api/* to the Azure API
  // (proxy.conf.json), because the API's CORS policy only allows claxified.com.
  // Production builds replace this file with environment.prod.ts (Azure URL).
  baseUrl: '/api/',
  posthogKey: 'phc_uUyjE8QdZDBnhMuarN4t3FWshkPahiGzKZwXJM7aTFKu',
  posthogHost: 'https://us.i.posthog.com',
};

/*
 * For easier debugging in development mode, you can import the following file
 * to ignore zone related error stack frames such as `zone.run`, `zoneDelegate.invokeTask`.
 *
 * This import should be commented out in production mode because it will have a negative impact
 * on performance if an error is thrown.
 */
// import 'zone.js/dist/zone-error';  // Included with Angular CLI.
