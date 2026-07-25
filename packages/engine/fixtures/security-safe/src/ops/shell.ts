import { execSync } from "child_process";

/** Static literal command — should not fire unsafe_command_execution */
export function listDir(): string {
  return execSync("ls").toString();
}
