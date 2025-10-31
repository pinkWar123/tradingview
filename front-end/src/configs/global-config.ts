interface AppConfig {
  apiUrl: string;
}

let config: AppConfig | null = null;

export async function loadConfig(): Promise<AppConfig> {
  if (config) return config;

  const response = await fetch('/config.json');
  config = await response.json();
  return config || { apiUrl: '' };
}
