using UnrealBuildTool;

public class AetheriaTarget : TargetRules
{
    public AetheriaTarget(TargetInfo target) : base(target)
    {
        Type = TargetType.Game;
        DefaultBuildSettings = BuildSettingsVersion.Latest;
        IncludeOrderVersion = EngineIncludeOrderVersion.Latest;
        ExtraModuleNames.Add("Aetheria");
    }
}
