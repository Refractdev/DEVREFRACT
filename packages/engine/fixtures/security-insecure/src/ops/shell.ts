import { exec } from "child_process";

/** Dynamic shell — command injection risk */
export function runUserCommand(userInput: string): void {
  exec(userInput);
}
