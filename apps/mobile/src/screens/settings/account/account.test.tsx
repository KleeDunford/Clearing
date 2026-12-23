import { account as words } from "@clearing/content/settings";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import type { SyncStatus } from "@/services/sync";
import { AccountScreen } from "./index";

// The sync service, without a server: what the screen asks for, and a status the test sets.
const mockOut: SyncStatus = {
  state: "signedOut",
  problem: null,
  email: null,
  lastSyncedAt: null,
  notCopied: 0,
};
const mockSync = { status: mockOut, listeners: new Set<() => void>(), asked: jest.fn() };
function mockSet(patch: Partial<SyncStatus>) {
  mockSync.status = { ...mockSync.status, ...patch };
  mockSync.listeners.forEach((listener) => listener());
}
jest.mock("@/services/sync", () => {
  const { useSyncExternalStore } = jest.requireActual("react");
  const service: Record<string, unknown> = {
    isSyncConfigured: true,
    useSync: () =>
      useSyncExternalStore(
        (changed: () => void) => {
          mockSync.listeners.add(changed);
          return () => mockSync.listeners.delete(changed);
        },
        () => mockSync.status,
      ),
  };
  for (const name of ["sendCode", "verifyCode", "cancelCode", "joinAccount", "syncNow", "signOut"])
    service[name] = (...input: unknown[]) => mockSync.asked(name, ...input);
  for (const name of ["deleteOnlineCopy", "deleteAccount"])
    service[name] = async () => {
      mockSync.asked(name);
      mockSet(mockOut);
      return true;
    };
  return service;
});
jest.mock(
  "react-native-safe-area-context",
  () => jest.requireActual("react-native-safe-area-context/jest/mock").default,
);
jest.mock("expo-router", () => ({
  ...jest.requireActual<object>("@/testing/router"),
  useRouter: () => ({ canGoBack: () => true, back: jest.fn() }),
}));

const become = (patch: Partial<SyncStatus>) => act(async () => mockSet(patch));
const press = (name: string) => fireEvent.press(screen.getAllByRole("button", { name }).at(-1)!);
const { problems } = words;

beforeEach(async () => {
  await become(mockOut);
  mockSync.asked.mockReset();
});

it("signs in with an email address and a code, and says when the code is wrong", async () => {
  await render(<AccountScreen />);
  await fireEvent.changeText(screen.getByLabelText(words.email.label), "ann@example.com");
  await press(words.email.send);
  expect(mockSync.asked).toHaveBeenLastCalledWith("sendCode", "ann@example.com");

  await become({ state: "codeSent", email: "ann@example.com" });
  await fireEvent.changeText(await screen.findByLabelText(words.code.label), "123456");
  await press(words.code.confirm);
  expect(mockSync.asked).toHaveBeenLastCalledWith("verifyCode", "123456");
  await become({ problem: "badCode" });
  expect(screen.getByText(problems.wrongCode)).toBeTruthy();

  await become({ state: "upToDate", problem: null });
  expect(await screen.findByText(words.signedIn.as("ann@example.com"))).toBeTruthy();
  expect(screen.getByText(words.signedIn.upToDate)).toBeTruthy();
});

it("asks before putting entries in a different account", async () => {
  await render(<AccountScreen />);
  await become({ state: "problem", problem: "otherAccount", email: "bob@example.com" });
  expect(await screen.findByText(words.otherAccount.title)).toBeTruthy();
  expect(mockSync.asked).not.toHaveBeenCalled();
  await press(words.otherAccount.join);
  expect(mockSync.asked).toHaveBeenLastCalledWith("joinAccount");
});

it("never calls the copy complete when some entries were left out", async () => {
  await render(<AccountScreen />);
  await become({ state: "upToDate", email: "ann@example.com", notCopied: 2 });
  expect(await screen.findByText(words.signedIn.notCopied(2))).toBeTruthy();
  expect(screen.queryByText(words.signedIn.upToDate)).toBeNull();
});

it("deletes the account only after a yes, and then says so", async () => {
  await render(<AccountScreen />);
  await become({ state: "upToDate", email: "ann@example.com" });
  await screen.findByText(words.signedIn.upToDate);
  await press(words.remove.button);
  expect(mockSync.asked).not.toHaveBeenCalled();
  await act(() => new Promise((done) => setTimeout(done, 500)));
  await press(words.remove.confirm);
  expect(mockSync.asked).toHaveBeenCalledWith("deleteAccount");
  expect(await screen.findByText(words.remove.done)).toBeTruthy();
});
