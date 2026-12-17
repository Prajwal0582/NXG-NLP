import { faBullhorn, faEnvelope, faGlobe, faUsers } from "@fortawesome/free-solid-svg-icons";
import type { IconDefinition } from "@fortawesome/fontawesome-svg-core";
import type { AdditionalServiceCardId } from "../../data/additionalServices";

export const SERVICE_ICONS: Record<AdditionalServiceCardId, IconDefinition> = {
  "email-direct-mail": faEnvelope,
  "meta-ads": faBullhorn,
  lookalike: faUsers,
  "search-web": faGlobe,
};
