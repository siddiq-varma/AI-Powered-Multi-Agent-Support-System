export const logger = {
  agent: (name: string, event: string, data?: any) => {
    const ts = new Date().toISOString().split('T')[1].slice(0, -1);
    console.log(`\x1b[36m[${name}]\x1b[0m ${event}`, data ? JSON.stringify(data) : '');
  },
  error: (name: string, error: any) => {
    console.error(`\x1b[31m[${name}] ERROR\x1b[0m`, error);
  },
};
