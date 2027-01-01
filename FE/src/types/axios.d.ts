import "axios";

declare module "axios" {
  interface AxiosRequestConfig {
    skipAuthRefresh?: boolean;
    skipErrorNotification?: boolean;
    retriedAfterRefresh?: boolean;
  }
}
