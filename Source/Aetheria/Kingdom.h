#pragma once
#include "CoreMinimal.h"
#include "GameFramework/Character.h"
#include "GameFramework/GameModeBase.h"
#include "GameFramework/HUD.h"
#include "Kingdom.generated.h"

UCLASS()
class AAetheriaMode : public AGameModeBase
{
    GENERATED_BODY()
public:
    AAetheriaMode();
    virtual void InitGame(const FString& Map, const FString& Options, FString& Error) override;
};

UCLASS()
class ACoastHUD : public AHUD
{
    GENERATED_BODY()
public:
    virtual void DrawHUD() override;
};

class UProceduralMeshComponent;
class UMaterialInstanceDynamic;
class UAudioComponent;
class UDirectionalLightComponent;
class USkyLightComponent;
class UExponentialHeightFogComponent;
class UVolumetricCloudComponent;

UCLASS()
class AExplorer : public ACharacter
{
    GENERATED_BODY()
public:
    AExplorer();
    virtual void BeginPlay() override;
    virtual void Tick(float Dt) override;
    virtual void CalcCamera(float Dt, FMinimalViewInfo& View) override;
    FString Row(int Index) const;
    int RowCount() const;
    int Panel=0, Cursor=0;
    bool Photo=false, Stats=false;
    float FrameMs=16;
private:
    void BuildCoast();
    void SetupAudio();
    void UpdateAudio(float Dt);
    void ReadControls(float Dt);
    void Change(int Sign);
    void Atmosphere(float Dt);
    void Benchmark(float Dt);
    void ApplyQuality();
    void Preset(int Choice);
    void SetView(int Scenario);
    UPROPERTY() TObjectPtr<AActor> Island;
    UPROPERTY() TArray<TObjectPtr<UMaterialInstanceDynamic>> Materials;
    UPROPERTY() TArray<TObjectPtr<UProceduralMeshComponent>> Flyers;
    UPROPERTY() TArray<TObjectPtr<UAudioComponent>> Sounds;
    UPROPERTY() TObjectPtr<UDirectionalLightComponent> Sun;
    UPROPERTY() TObjectPtr<USkyLightComponent> Sky;
    UPROPERTY() TObjectPtr<UExponentialHeightFogComponent> Fog;
    UPROPERTY() TObjectPtr<UVolumetricCloudComponent> Clouds;
    UPROPERTY() TObjectPtr<UProceduralMeshComponent> Door;
    UPROPERTY() TObjectPtr<UProceduralMeshComponent> Rain;
    UPROPERTY() TObjectPtr<UProceduralMeshComponent> Cape;
    UPROPERTY() TObjectPtr<UProceduralMeshComponent> Stars;
    UPROPERTY() TObjectPtr<UProceduralMeshComponent> Moon;
    UPROPERTY() TObjectPtr<UProceduralMeshComponent> Rainbow;
    UPROPERTY() TObjectPtr<UProceduralMeshComponent> Aurora;
    UPROPERTY() TObjectPtr<UProceduralMeshComponent> Motes;
    UPROPERTY() TObjectPtr<UProceduralMeshComponent> Flakes;
    float LunarDay=8;
    float PhotoFov=78;
    bool BeforePhoto=false;
    int Climate=1, Detail=5, Resolution=0;
    float Desired[8]={}, Weather[8]={};
    float Blend=8, Hours=10.6, ClockRate=1, Cycle=0, Age=0, Soak=0, Snow=0, Flash=0;
    float Fov=71, Sensitivity=.115, SoundClock=0, Thunder=-1, DoorAngle=0, Bob=0, UpdateClock=0;
    bool Flight=false, Swimming=false, Third=false, Open=false, Automatic=false, HeadBob=false, Indoors=false;
    bool Testing=false;
    bool FirstFrame=true;
    int Scene=-1;
    double Start=0, Previous=0;
    FString Samples;
};
