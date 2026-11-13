import EntityPage from "../components/EntityPage/EntityPage";
import { adminsConfig } from "../config/adminsConfig";

export default function Admins() {
  return <EntityPage config={adminsConfig} />;
}