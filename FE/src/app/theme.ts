import type {} from "@mui/x-data-grid/themeAugmentation";
import { alpha, createTheme } from "@mui/material/styles";

const ACCENT = "#FD3706";
const INK = "#222026";
const STONE = "#DBDBDB";
const CANVAS = "#EEF0F2";
const MUTED = "#7B7A80";
const LINE = "#ECECEE";
const FIELD = "#F6F6F7";

export const theme = createTheme({
  palette: {
    primary: {
      main: ACCENT,
      contrastText: "#FFFFFF",
    },
    secondary: {
      main: INK,
      contrastText: "#FFFFFF",
    },
    text: {
      primary: INK,
      secondary: MUTED,
    },
    background: {
      default: CANVAS,
      paper: "#FFFFFF",
    },
    divider: LINE,
    grey: {
      100: FIELD,
      200: LINE,
      300: STONE,
    },
    action: {
      hover: alpha(INK, 0.04),
      selected: alpha(INK, 0.08),
    },
  },
  shape: {
    borderRadius: 12,
  },
  typography: {
    fontFamily: [
      "Archivo Variable",
      "Archivo",
      "-apple-system",
      "BlinkMacSystemFont",
      "Segoe UI",
      "sans-serif",
    ].join(","),
    fontWeightBold: 600,
    h4: { fontWeight: 500, letterSpacing: "-0.02em" },
    h5: { fontWeight: 500, fontSize: "1.75rem", letterSpacing: "-0.02em" },
    h6: { fontWeight: 500, fontSize: "1.125rem", letterSpacing: "-0.01em" },
    subtitle1: { fontWeight: 500 },
    subtitle2: { fontWeight: 500 },
    button: { fontWeight: 500, textTransform: "none" },
  },
  components: {
    MuiCssBaseline: {
      styleOverrides: {
        body: {
          fontVariantNumeric: "tabular-nums",
        },
      },
    },
    MuiPaper: {
      defaultProps: {
        elevation: 0,
      },
      styleOverrides: {
        rounded: {
          borderRadius: 24,
        },
      },
    },
    MuiCard: {
      defaultProps: {
        variant: "elevation",
      },
      styleOverrides: {
        root: {
          borderRadius: 24,
        },
      },
    },
    MuiCardHeader: {
      styleOverrides: {
        root: {
          padding: "24px 28px 8px",
        },
      },
    },
    MuiCardContent: {
      styleOverrides: {
        root: {
          padding: "16px 28px 28px",
          "&:last-child": {
            paddingBottom: 28,
          },
        },
      },
    },
    MuiButton: {
      defaultProps: {
        disableElevation: true,
      },
      styleOverrides: {
        root: {
          borderRadius: 12,
          paddingInline: 18,
          minHeight: 40,
        },
        sizeSmall: {
          minHeight: 32,
          paddingInline: 12,
          borderRadius: 10,
        },
      },
      variants: [
        {
          props: { variant: "outlined", color: "primary" },
          style: {
            backgroundColor: "#FFFFFF",
            borderColor: STONE,
            color: INK,
            "&:hover": {
              backgroundColor: FIELD,
              borderColor: STONE,
            },
          },
        },
        {
          props: { variant: "text", color: "primary" },
          style: {
            color: INK,
          },
        },
        {
          props: { variant: "contained", color: "secondary" },
          style: {
            "&:hover": {
              backgroundColor: "#000000",
            },
          },
        },
      ],
    },
    MuiIconButton: {
      styleOverrides: {
        root: {
          borderRadius: 10,
        },
      },
    },
    MuiTextField: {
      defaultProps: {
        size: "small",
      },
    },
    MuiOutlinedInput: {
      styleOverrides: {
        root: {
          borderRadius: 12,
          backgroundColor: "#FFFFFF",
          "& .MuiOutlinedInput-notchedOutline": {
            borderColor: STONE,
          },
          "&:hover .MuiOutlinedInput-notchedOutline": {
            borderColor: MUTED,
          },
          "&.Mui-focused .MuiOutlinedInput-notchedOutline": {
            borderColor: INK,
            borderWidth: 1,
          },
        },
      },
    },
    MuiInputLabel: {
      styleOverrides: {
        root: {
          "&.Mui-focused": {
            color: INK,
          },
        },
      },
    },
    MuiChip: {
      styleOverrides: {
        root: {
          borderRadius: 8,
          fontWeight: 500,
        },
      },
    },
    MuiTooltip: {
      defaultProps: {
        arrow: true,
      },
      styleOverrides: {
        tooltip: {
          backgroundColor: INK,
          borderRadius: 8,
          fontSize: 13,
          padding: "6px 10px",
        },
        arrow: {
          color: INK,
        },
      },
    },
    MuiDialog: {
      styleOverrides: {
        paper: {
          borderRadius: 24,
        },
      },
    },
    MuiDialogTitle: {
      styleOverrides: {
        root: {
          fontWeight: 500,
          padding: "24px 28px 8px",
        },
      },
    },
    MuiDialogContent: {
      styleOverrides: {
        root: {
          padding: "8px 28px",
        },
      },
    },
    MuiDialogActions: {
      styleOverrides: {
        root: {
          padding: "16px 28px 24px",
        },
      },
    },
    MuiMenu: {
      styleOverrides: {
        paper: {
          borderRadius: 16,
          marginTop: 6,
          boxShadow: "0 12px 32px rgba(34, 32, 38, 0.12)",
        },
      },
    },
    MuiPopover: {
      styleOverrides: {
        paper: {
          borderRadius: 16,
          boxShadow: "0 12px 32px rgba(34, 32, 38, 0.12)",
        },
      },
    },
    MuiMenuItem: {
      styleOverrides: {
        root: {
          borderRadius: 8,
          marginInline: 6,
        },
      },
    },
    MuiAlert: {
      styleOverrides: {
        root: {
          borderRadius: 14,
        },
      },
    },
    MuiToggleButtonGroup: {
      styleOverrides: {
        root: {
          backgroundColor: FIELD,
          borderRadius: 12,
          padding: 4,
          gap: 4,
        },
        grouped: {
          border: 0,
          borderRadius: 10,
          "&.MuiToggleButtonGroup-firstButton, &.MuiToggleButtonGroup-lastButton": {
            borderRadius: 10,
          },
        },
      },
    },
    MuiToggleButton: {
      styleOverrides: {
        root: {
          textTransform: "none",
          color: INK,
          fontWeight: 500,
          "&.Mui-selected, &.Mui-selected:hover": {
            backgroundColor: ACCENT,
            color: "#FFFFFF",
          },
        },
      },
    },
    MuiTableCell: {
      styleOverrides: {
        root: {
          borderBottomColor: LINE,
        },
        head: {
          color: MUTED,
          fontSize: 13,
          fontWeight: 400,
        },
        body: {
          paddingTop: 14,
          paddingBottom: 14,
        },
      },
    },
    MuiBreadcrumbs: {
      styleOverrides: {
        root: {
          color: MUTED,
        },
      },
    },
    MuiLinearProgress: {
      styleOverrides: {
        root: {
          borderRadius: 4,
        },
      },
    },
    MuiDataGrid: {
      styleOverrides: {
        root: {
          border: 0,
          "--DataGrid-rowBorderColor": LINE,
          "--DataGrid-containerBackground": "#FFFFFF",
          "& .MuiDataGrid-columnHeaderTitle": {
            color: MUTED,
            fontSize: 13,
            fontWeight: 400,
          },
          "& .MuiDataGrid-columnSeparator": {
            display: "none",
          },
          "& .MuiDataGrid-cell": {
            display: "flex",
            alignItems: "center",
            lineHeight: 1.5,
          },
          "& .MuiDataGrid-cell--textRight": {
            justifyContent: "flex-end",
          },
          "& .MuiDataGrid-cell:focus, & .MuiDataGrid-cell:focus-within, & .MuiDataGrid-columnHeader:focus, & .MuiDataGrid-columnHeader:focus-within":
            {
              outline: "none",
            },
        },
      },
    },
  },
});
