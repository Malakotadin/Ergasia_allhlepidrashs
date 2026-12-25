// what's going on right now?

import { useEffect, useState } from "react";
import {
    limits,
    pvPowerW,
    heatingPowerW,
    WaterNetLph,
    energyBalance,
    autonomyHours,
    restrictValue,
    irrigationError
} from '../models/SubsystemB';


const weather = {
    normal: { G: 300, f: 0.8, Tout: 200 },
    storm: { G: 100, f: 0.5, Tout: 190 },
};

const flows = {
    inflow: 10,
    recycled: 15,
    consumption: 30,
    leak: 1,
};

const initialState = {
    minute: 0,
    storm: false,
    paused: false,
    batteryKWh: 30,
    tankL: 700,
    zones: { A: 45, B: 40 },
    schedule: null,
    message: '',

};

function derive(s) {
    const w = weather[s.storm ? 'stsorm' : 'normal'];
    const pvKW = pvPowerW(0.2, 199, w.G, w.f) / 1000;
    const heatingKW = heatingPowerW(0.2, 500, 300, w.Tout);
    const balance = energyBalance({ pvKW, heatingKW, criticalKW: 2, defferableKW: 4, paused: s.paused });

    return {
        ...w,
        pvKW,
        heatingKW,
        ...balance,
        autonomyH: autonomyHours(s.batteryKWh, balance.netKW),
        waterNet: WaterNetLph(flows)
    };
}

function step(s) {
    const { netKW, waterNet } = derive(s);
    const next = {
        ...s,
        minute: s.minute + 1,
        batteryKWh: restrictValue(s.batteryKWh + netKW / 60, 0, limits.batteryKWh),
        tankL: restrictValue(s.tankL, waterNet / 60, 0, limits.tankMaxL),
        zones: { A: restrictValue(s.zones.A - 0.01, 100), B: restrictValue(s.zones.B - 0.01, 0, 100) },
    };
    const job = s.schedule;
    if (job && next.minute > job.at) {
        next.schedule = null;

        if (irrigationError(job.liters, 0, next.tankL)) {
            next.message = 'h ardeufsi tis zoones apetuxe, den ftanei to nero'
        } else {
            next.tankL -= job.liters;
            next.zones[job.zone] = restrictValue(next.zones[job.zone] + job.litters * 0.2, 0, 100);
            next.message = 'i ardefsi tis zones oloklirothike'
        }
    }
    return next;
}


export function useSubsystemB() {
    const [state, setState] = useState(initialState);

    useEffect(() => {
        const id = setInterval(() => setState(step), 1000);
        return () => clearInterval(id);
    }, []);



    const actions = {
        toggleStorm: () => setState((s) => ({...s, storm: !s.storm })),
        togglePause: () => setState((s) => ({...s, paused: !s.paused })),
        schedule: (zone, liters, delayMin) =>
            setState((s) => ({
                ...s,
                schedule: { zone, liters, at: s.minute + delayMin },
                message: `Προγραμματίστηκε άρδευση στη ζώνη ${zone}.`,
            })),
        cancel: () => setState((s) => ({...s, schedule: null, message: 'Η άρδευση ακυρώθηκε.' })),
    };

    return { state, values: derive(state), actions };

}