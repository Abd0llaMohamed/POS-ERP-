sed -i "s/import { startShift, endShift, getShifts } from '..\/controllers\/shiftController';/import { startShift, endShift, getShifts, getShiftDetails } from '..\/controllers\/shiftController';/g" src/routes/shiftRoutes.ts
sed -i "s/router.get('\/', authenticate, authorize(\['Admin', 'Viewer'\]), getShifts);/router.get('\/', authenticate, authorize(['Admin', 'Viewer']), getShifts);\nrouter.get('\/:id\/details', authenticate, authorize(['Admin', 'Viewer']), getShiftDetails);/g" src/routes/shiftRoutes.ts
bash update_routes.sh
