import { useCallback, useMemo, type ComponentType, type ReactNode } from "react";
import { Text, View } from "react-native";
import { useTranslation } from "react-i18next";
import FileDiff from "lucide-react-native/icons/file-diff";
import GitCommitHorizontal from "lucide-react-native/icons/git-commit-horizontal";
import { StyleSheet, withUnistyles } from "react-native-unistyles";
import invariant from "tiny-invariant";
import { z } from "zod";
import { useRetainedPanelActive } from "@/components/retained-panel";
import { PaneContentToolbar } from "@/components/ui/pane-content-toolbar";
import { useIsCompactFormFactor } from "@/constants/layout";
import { isWeb } from "@/constants/platform";
import { useChangesPreferences } from "@/hooks/use-changes-preferences";
import { useAppSettings } from "@/hooks/use-settings";
import { createLazyPanel } from "@/panels/lazy-panel";
import { usePaneContext } from "@/panels/pane-context";
import { PanelLoading } from "@/panels/panel-loading";
import { definePanel, type PanelDescriptor, type PanelPresentation } from "@/panels/panel-registry";
import { commitDiffTabLabel } from "@/panels/tab-labels";
import { usePanelState } from "@/panels/use-panel-state";
import { useWorkspaceDirectory } from "@/stores/session-store-hooks";
import type { WorkspaceTabTarget } from "@/workspace-tabs/model";

const ThemedFileDiff = withUnistyles(FileDiff);
const ThemedGitCommitHorizontal = withUnistyles(GitCommitHorizontal);

// Load the diff renderers on first use to keep them out of the entry bundle.
const ChangesPanel = createLazyPanel(
  async () => (await import("./diff-panel-content")).ChangesPanel,
  <PanelLoading testID="changes-panel-loading" />,
);

const CommitDiffPanel = createLazyPanel(
  loadCommitDiffPanel,
  <PanelLoading testID="commit-diff-panel-loading" />,
);

const workingDiffPresentation = {
  label: (t) => t("panels.diff.diffLabel"),
  subtitle: (t) => t("panels.diff.changesSubtitle"),
  tooltip: (t) => t("panels.diff.changesSubtitle"),
  icon: ThemedFileDiff,
} satisfies PanelPresentation;

const changesTreePresentation = {
  label: (t) => t("panels.diff.changesLabel"),
  subtitle: (t) => t("panels.diff.changesSubtitle"),
  tooltip: (t) => t("panels.diff.changesSubtitle"),
  icon: ThemedFileDiff,
} satisfies PanelPresentation;

function useCommitDiffPanelDescriptor(
  target: Extract<WorkspaceTabTarget, { kind: "commit_diff" }>,
): PanelDescriptor {
  const { t } = useTranslation();
  return {
    label: commitDiffTabLabel(target.sha),
    subtitle: t("panels.diff.commitSubtitle"),
    tooltip: target.sha,
    titleState: "ready",
    icon: ThemedGitCommitHorizontal,
    statusBucket: null,
  };
}

export const workingDiffPanelRegistration = definePanel("working_diff", {
  component: ChangesPanel,
  presentation: workingDiffPresentation,
});

export const changesTreePanelRegistration = definePanel("changes_tree", {
  component: ChangesPanel,
  presentation: changesTreePresentation,
});

export const commitDiffPanelRegistration = definePanel("commit_diff", {
  component: CommitDiffPanel,
  useDescriptor: useCommitDiffPanelDescriptor,
});

const commitDiffStateSchema = z.strictObject({
  collapsedFilePaths: z.array(z.string()),
});
const defaultCommitDiffState: z.infer<typeof commitDiffStateSchema> = { collapsedFilePaths: [] };

let loadedCommitDiffPanel: ComponentType | undefined;

// The fork's commit diff supplies the same persisted collapse state as the working diff.
async function loadCommitDiffPanel(): Promise<ComponentType> {
  const [
    { DiffDocument, useDiffScrollStateRef },
    { DiffLayoutToggle, resolveDiffLayout },
    { useCommitDiffFiles },
  ] = await Promise.all([
    import("@/git/diff-document"),
    import("@/git/diff-pane"),
    import("@/git/use-diff-files"),
  ]);

  loadedCommitDiffPanel ??= function CommitDiffPanelContent() {
    const { t } = useTranslation();
    const { workspace, target } = usePaneContext();
    const { serverId, workspaceId } = workspace;
    const isActive = useRetainedPanelActive();
    const cwd = useWorkspaceDirectory(serverId, workspaceId);
    const { settings } = useAppSettings();
    const { preferences, updatePreferences } = useChangesPreferences();
    const isCompact = useIsCompactFormFactor();
    const canUseSplitLayout = isWeb && !isCompact;
    const layout = resolveDiffLayout(preferences.layout, canUseSplitLayout);
    const displayPreferences = useMemo(
      () => ({
        layout,
        wrapLines: preferences.wrapLines,
        codeFontSize: settings.codeFontSize,
        monoFontFamily: settings.monoFontFamily,
      }),
      [layout, preferences.wrapLines, settings.codeFontSize, settings.monoFontFamily],
    );
    const toggleLayout = useCallback(() => {
      void updatePreferences({ layout: preferences.layout === "unified" ? "split" : "unified" });
    }, [preferences.layout, updatePreferences]);
    invariant(target.kind === "commit_diff", "CommitDiffPanel requires commit_diff target");
    const diffScrollStateRef = useDiffScrollStateRef(`${serverId}:${cwd ?? ""}:${target.sha}`);
    const { files, isLoading, error, capabilityMissing } = useCommitDiffFiles({
      serverId,
      cwd: cwd ?? "",
      sha: target.sha,
      enabled: Boolean(cwd),
    });
    const mode = useMemo(() => ({ kind: "commit" as const }), []);
    const [commitDiffState, setCommitDiffState] = usePanelState(
      commitDiffStateSchema,
      defaultCommitDiffState,
    );
    const setCollapsedFilePaths = useCallback(
      (collapsedFilePaths: string[]) => setCommitDiffState({ collapsedFilePaths }),
      [setCommitDiffState],
    );
    const collapseState = useMemo(
      () => ({ paths: commitDiffState.collapsedFilePaths, onChange: setCollapsedFilePaths }),
      [commitDiffState.collapsedFilePaths, setCollapsedFilePaths],
    );

    let body: ReactNode;
    if (!cwd) {
      body = <PanelState message={t("panels.diff.directoryMissing")} />;
    } else if (capabilityMissing) {
      body = (
        <PanelState
          message={t("panels.diff.capabilityMissing")}
          testID="commit-diff-capability-missing"
        />
      );
    } else if (error) {
      body = (
        <PanelState message={t("panels.diff.loadError")} tone="error" testID="commit-diff-error" />
      );
    } else if (isLoading && files.length === 0) {
      body = <PanelState message={t("workspace.tabs.loading")} testID="commit-diff-loading" />;
    } else if (files.length === 0) {
      body = <PanelState message={t("panels.diff.empty")} testID="commit-diff-empty" />;
    } else if (isActive) {
      body = (
        <DiffDocument
          files={files}
          collapseState={collapseState}
          scrollStateRef={diffScrollStateRef}
          displayPreferences={displayPreferences}
          mode={mode}
        />
      );
    } else {
      body = null;
    }

    return (
      <View style={styles.container} testID="commit-diff-panel">
        {canUseSplitLayout ? (
          <PaneContentToolbar style={styles.toolbar} testID="commit-diff-header">
            <View style={styles.toolbarActions} testID="commit-diff-toolbar">
              <DiffLayoutToggle
                layout={preferences.layout}
                isMobile={isCompact}
                testID="commit-diff-toggle-layout"
                onToggle={toggleLayout}
              />
            </View>
          </PaneContentToolbar>
        ) : null}
        <View style={styles.body}>{body}</View>
      </View>
    );
  };
  return loadedCommitDiffPanel;
}

function PanelState({
  message,
  tone = "muted",
  testID,
}: {
  message: string;
  tone?: "muted" | "error";
  testID?: string;
}) {
  return (
    <View style={styles.centerState} testID={testID}>
      <Text style={tone === "error" ? styles.errorText : styles.mutedText}>{message}</Text>
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  container: {
    flex: 1,
    minHeight: 0,
  },
  toolbar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: theme.spacing[2],
    paddingRight: theme.spacing[2],
  },
  toolbarActions: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-end",
    gap: theme.spacing[1],
  },
  body: {
    flex: 1,
    minHeight: 0,
  },
  centerState: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: theme.spacing[6],
    paddingTop: theme.spacing[16],
  },
  mutedText: {
    fontSize: theme.fontSize.base,
    color: theme.colors.foregroundMuted,
    textAlign: "center",
  },
  errorText: {
    fontSize: theme.fontSize.base,
    color: theme.colors.destructive,
    textAlign: "center",
  },
}));
