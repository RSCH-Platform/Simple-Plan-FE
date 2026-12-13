const APP_NAME = "Simple-Plan";

const pageTitles: Record<string, string> = {
  "/": "Dashboard",
  "/dashboard": "Dashboard",
  "/master-data": "Master Data",
  "/inventaris": "Inventaris Aset",
  "/inventory": "Inventaris Aset",
  "/helpdesk": "Helpdesk",
  "/maintenance": "Maintenance",
  "/back-up-data": "Back Up Data",
  "/design-graphic": "Desain Grafis",
  "/graphic-design": "Desain Grafis",
  "/report": "Laporan",
  "/notification": "Notifikasi",
  "/login": "Login",
  "/unauthorized": "Akses Ditolak",
};

export function getPageTitle(pathname: string): string {
  const basePath = `/${pathname.split("/")[1]}`;
  const pageName = pageTitles[basePath];

  return pageName ? `${pageName} - ${APP_NAME}` : APP_NAME;
}
