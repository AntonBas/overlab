export const controllerName: string | undefined = import.meta.env
  .VITE_CONTROLLER_NAME;
export const controllerAddress: string | undefined = import.meta.env
  .VITE_CONTROLLER_ADDRESS;
export const contactEmail: string | undefined = import.meta.env
  .VITE_CONTACT_EMAIL;

export function supportUrl(): string | undefined {
  const url: string | undefined = import.meta.env.VITE_SUPPORT_URL;
  return url?.startsWith("https://") ? url : undefined;
}
