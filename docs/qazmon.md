# Qazmon style

Choose **New character → Qazmon**, then select a starter. For an existing library project, choose **Body → Style → Qazmon**. A customized lighting preset stays in place. Choose **Shading → Qazmon** to apply the material treatment separately.

The CLI also accepts the new build and preset. Save this recipe as `exports/example.json` in a checkout with the dependencies installed.

```json
{
  "name": "Field study",
  "body": "Male",
  "build": "Qazmon",
  "shading": { "preset": "Qazmon" }
}
```

Run `node tools/create.mjs exports/example.json field-study` to write the project and VRM. Keep the project for changes to proportions, clothes and hairstyles. Imported VRMs retain their own skeleton and have limited editing controls.

## Geometry

The deformation in [qazmon.js](../src/qazmon.js) uses the skull cap and iris positions as anchors. It lowers the pelvis and shoulders, adjusts the limbs and widens each foot around the ankle. The same mapping moves the joints, clothing and facial expression endpoints. Each normal follows the local surface deformation. The shape works with both fitted starters and the existing physique controls.

## Materials

The VRM contains MToon shading, outlines, rim parameters and face textures. The [Three.js loader](../src/integration/loader.mjs) adds soft directional lighting and distinct highlights for hair, skin, fabric and leather. Use the same loader for close visual comparisons. Other engines using only MToon may render different highlights.

## Verification

Run `node --test tools/test-qazmon.mjs`, `npm test` and `npm run build`. The two starter previews and the style tile are renders of the bundled library starters. Check individual outfits and accessories in motion after changing proportions.
