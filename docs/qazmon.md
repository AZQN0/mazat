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

The Qazmon build combines physique and proportion controls in one deformation. Old projects retain their saved numbers and render with the revised body shape. Reopen an archived VRM to see the previous baked result.

The field in [qazmon.js](../src/qazmon.js) uses the rest shoulder line, wrists, elbows and hips. The torso curves use half-width samples from the two library bases. Recalibrate those samples when replacing a base mesh. The knee blends the neighbouring volumes, and the ankle and forearm use their own joint axes. The same mapping moves the joints, skin, clothing and facial expression endpoints. Each normal follows the local surface deformation.

### Proportions

In **Body → Proportions**, adjust the overall silhouette before choosing the final clothing. **Body age (years)** accepts whole years from 20 to 65, with 35 as the reference for existing projects. The other sliders in the project’s `values` object accept numbers from -100 to 100 and default to zero. Existing projects keep their saved slider values. Changing the physique preset preserves these ratios.

| Slider | Project key | Increasing the value |
| --- | --- | --- |
| Body age (years) | `age` | Interpolates adult body silhouettes at 20, 35, 50 and 65 while keeping the head and face fixed |
| Shoulder roundness | `shoulderRoundness` | Rounds the top of the deltoid and eases its transition into the upper arm without raising the arm joint. Positive settings locally subdivide the native shoulder mesh, changing its vertex count. |
| Pectoral transition | `pectoralFlow` | Extends the pectoral curve into the front of the shoulder. Positive values also soften the shading across the armpit. |
| Shoulder transition | `shoulderFlow` | Blends the shoulder blade into the rear deltoid and eases the underside of the raised arm. |
| Seat to thigh transition | `thighFlow` | Spreads the change in depth below the pelvis across the upper hamstrings. |
| Profile balance | `profileBalance` | Balances the trunk above the thigh, rounds the shoulder and brings the calf curve closer to the knee |
| Head size | `headSize` | Enlarges the head and hair around a pivot below the eyes |
| Body width | `bodyWidth` | Broadens the trunk and moves the arms outward |
| Abdomen volume | `midsection` | Adds width and forward depth around the waist |
| Shoulder slope | `shoulderSlope` | Lowers the shoulder socket and arm together, keeping the neck fixed |
| Chest height | `chestHeight` | Lifts the lower chest and softens its crease while preserving the arm pivot |
| Hip contour | `hipContour` | Carries width toward the high hip, with a rounder transition into the thigh |
| Thorax depth | `thoraxDepth` | Adds depth around the shoulder blades and upper chest, blending into the deltoid |
| Lumbar fullness | `lumbarFill` | Fills the lower back without expanding the abdomen |
| Glute height | `seatHeight` | Moves the fullest part of the rear contour up or down along the thigh |
| Upper thigh fullness | `upperThigh` | Adds volume across the outer hip, gluteal fold and upper thigh |
| Leg length | `legLength` | Raises the pelvis while keeping the feet in place |
| Arm length | `armLength` | Extends the reach up to the wrist |
| Hand size | `handSize` | Enlarges the hands from the wrist |
| Foot size | `footSize` | Scales each foot and blends into the ankle |

Age is an artistic preset applied to the saved physique. From 20 to 35, the shoulders fill out. At 50 the waist broadens, and toward 65 the shoulders relax and the arms taper. These choices describe one interpretation of the character. Adjust individual proportions independently. Returning to 35 removes the offsets. Double-clicking the age slider restores this reference. Other builds ignore it. The Qazmon shading preset also softens the ink marks on the stock torso atlas.

Profile adjustments are independent of age. Check the angles from both sides with the arms extended. Adjust thorax depth first, then lumbar fullness and glute height. Compare the upper back, waist and seat against the same vertical line. Keep the camera and pose fixed when comparing shapes.

Use a front view to check span and a side view to check depth. Measure the same landmarks and pose before comparing variants. Hats and thick soles change the visible height. Review the collar, cuffs and trouser legs after large changes.

For a broad build, compare both a T-pose and a relaxed pose. Check the armpit clearance and shoulder contour as the arm rotates. Adjust the width of the pelvis first, then upper thigh fullness and seat projection in profile. The thigh, glutes and lower back share a smooth depth curve. The hip and thigh pick up some of the abdominal volume when a large midsection is paired with narrow hips. The upper arm and shoulder adapt to rib cage width and shoulder slope. This softens the effect of opposing controls near their limits without changing the saved values. Fully adducted arms can still intersect the torso.

To check the limits on a library starter, set body width, midsection, upper arms, shoulder slope and glutes to +100. Set shoulder width, hips, upper thigh fullness and thighs to −100. Inspect the shoulder arc with the arm lowered and the back of the thigh in profile. Reverse the settings and check that the waist still joins the pelvis smoothly.

## Materials

The VRM contains MToon shading, outlines, rim parameters and face textures. The [Three.js loader](../src/integration/loader.mjs) adds soft directional lighting and distinct highlights for hair, skin, fabric and leather. Use the same loader for close visual comparisons. Other engines using only MToon may render different highlights.

## Verification

Run `node --test tools/test-qazmon.mjs`, `npm test` and `npm run build`. The two starter previews and the style tile are renders of the bundled library starters. Check individual outfits and accessories in motion after changing proportions.
