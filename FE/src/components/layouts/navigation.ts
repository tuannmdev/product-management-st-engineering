import type { SvgIconComponent } from "@mui/icons-material";
import CategoryOutlinedIcon from "@mui/icons-material/CategoryOutlined";
import DashboardOutlinedIcon from "@mui/icons-material/DashboardOutlined";
import Inventory2OutlinedIcon from "@mui/icons-material/Inventory2Outlined";
import LocalOfferOutlinedIcon from "@mui/icons-material/LocalOfferOutlined";
import TuneOutlinedIcon from "@mui/icons-material/TuneOutlined";

import { paths } from "@/config/paths";

export type NavigationItem = {
  label: string;
  to: string;
  icon: SvgIconComponent;
  end?: boolean;
};

export type NavigationGroup = {
  title?: string;
  items: NavigationItem[];
};

export const navigation: NavigationGroup[] = [
  {
    items: [
      {
        label: "Dashboard",
        to: paths.app.dashboard.getHref(),
        icon: DashboardOutlinedIcon,
        end: true,
      },
      { label: "Products", to: paths.app.products.getHref(), icon: Inventory2OutlinedIcon },
    ],
  },
  {
    title: "Catalog",
    items: [
      { label: "Categories", to: paths.app.categories.getHref(), icon: CategoryOutlinedIcon },
      { label: "Brands", to: paths.app.brands.getHref(), icon: LocalOfferOutlinedIcon },
      { label: "Attributes", to: paths.app.attributes.getHref(), icon: TuneOutlinedIcon },
    ],
  },
];
