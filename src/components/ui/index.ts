/**
 * Design-system barrel.
 *
 * All shared UI lives under `@/components/ui` and is re-exported here so
 * feature code imports from a single, stable path.
 */

export { Button } from "./Button";
export type { ButtonProps } from "./Button";

export { Card, CardHeader, CardBody, CardFooter, StatCard } from "./Card";

export {
  Badge,
  DemoBadge,
  AppointmentStatusBadge,
  WaitlistStatusBadge,
  TrustBadge,
  VerificationBadge,
  BookingMethodBadge,
  IntegrationBadge,
} from "./Badge";
export type { BadgeProps } from "./Badge";

export {
  FormField,
  describedBy,
  Input,
  Textarea,
  Select,
  Checkbox,
  RadioGroup,
  Toggle,
} from "./Form";
export type { InputProps, TextareaProps, SelectProps, CheckboxProps } from "./Form";

export {
  Alert,
  EmptyState,
  ErrorState,
  Skeleton,
  SkeletonCard,
  SkeletonList,
  Progress,
  Pagination,
} from "./Feedback";
export type { AlertProps, EmptyStateProps, ErrorStateProps, PaginationProps } from "./Feedback";

export { Dialog } from "./Dialog";
export type { DialogProps } from "./Dialog";

export { Tabs, TabPanel } from "./Tabs";
export type { TabItem, TabsProps } from "./Tabs";

export { Table } from "./Table";
export type { Column, TableProps } from "./Table";
