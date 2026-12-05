Newborn simulation media

Open newborn-preview.html directly in Edge or Chrome to inspect the patient states and BVM interaction. No server or build step is required. The main course uses these controls in Guided Resuscitation and the Solo Run.

States:
- Absent breathing: nr-floppy-still.mp4, completely still.
- Gasping: nr-floppy-gasp.mp4, one isolated mouth opening and chest heave per loop.
- Regular breathing: nr-breathing.mp4, recovered pose.
- Learner ventilation: a 32-frame chest atlas is scrubbed from rest to inflation while Squeeze is held. It returns to rest after release. The BVM equipment photograph compresses with the same input. This view focuses on the chest response; it does not replace the unfinished mask/grip teaching images.
- Ineffective ventilation: the scenario-selected breath moves the bag but holds the chest at its resting frame. The no-rise correction question is shown only after the existing valid-duration check. Correcting the airway restores chest rise on subsequent attempts.

Timing, feedback thresholds, breath counts, case selection and clinical decisions remain from the course. Pointer capture, keyboard Space/Enter, cancellation, focus loss and cleanup on navigation are supported. Cancelled holds do not count as breaths.

The rendered term-newborn media is used for term cases only. Earlier-gestation cases retain the existing drawn visual with the corrected interaction. A medically suitable preterm asset is still pending.

All three MP4s: 1600 x 1000, 30 fps, four seconds, H.264, no audio, under 3 MB each. Chest atlas: 8 columns x 4 rows; each runtime frame is 800 x 500, packed into a 6400 x 2000 JPEG. Full-resolution source poses are in newborn-resuscitation/work/interactive. Rendering and packing scripts are in newborn-resuscitation/work.

Working 3D visual quality remains a draft. These renders do not resolve the outstanding mask grip, encircling-hand or newborn-model fidelity issues. The animation is an illustrative visual response, not a measured physiological model.

Behavioral checks: node newborn-resuscitation/work/test-newborn-media.cjs

Model credit: Baby by darksoundlab. Source: https://sketchfab.com/3d-models/baby-452ee1d9783e49f2a480fca806014b91 . Source listing license: CC Attribution (see source for license version). Modified materials, posing, cap, environment and chest/mouth animation. The user's BVM equipment image remains part of the existing course. Retain attribution when distributing media.
