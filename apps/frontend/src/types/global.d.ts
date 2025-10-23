declare global {
  interface Window {
    Clerk?: {
      loaded: boolean;
      user?: any;
      session?: {
        getToken: () => Promise<string>;
      };
    };
  }
}

export {};