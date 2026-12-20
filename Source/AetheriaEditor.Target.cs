using UnrealBuildTool;

public class AetheriaEditorTarget : TargetRules
{
    public AetheriaEditorTarget(TargetInfo target) : base(target)
    {
        Type = TargetType.Editor;
        DefaultBuildSettings = BuildSettingsVersion.Latest;
        IncludeOrderVersion = EngineIncludeOrderVersion.Latest;
        ExtraModuleNames.Add("Aetheria");
    }
}
