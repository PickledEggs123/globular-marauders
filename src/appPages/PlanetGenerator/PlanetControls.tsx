import {Fragment} from 'react';

function ControlAction({keyboard, mouse, gamepad, children}: {keyboard?: string, mouse?: string, gamepad?: string, children: string}) {
    return (
        <>
            <dt>
                {[keyboard, mouse, gamepad].filter(Boolean).map((binding, index) => (
                    <Fragment key={binding}>
                        {index > 0 && ' or '}
                        <kbd>{binding}</kbd>
                    </Fragment>
                ))}
            </dt>
            <dd>{children}</dd>
        </>
    );
}

export default function PlanetControls() {
    return (
        <details onClick={event => event.stopPropagation()}>
            <summary>Controls</summary>
            <div className="controls-list">
                <p>Left-click the scene to capture the mouse. Press <kbd>Esc</kbd> to release it.</p>
                <h3>Ship and shore</h3>
                <dl>
                    <ControlAction keyboard="R" gamepad="Top face button (Y / Triangle)">Switch between the ship and its shore party.</ControlAction>
                    <ControlAction mouse="Left-click" gamepad="Right bumper (RB / R1)">Choose a destination on land for the shore party or on water for the ship.</ControlAction>
                    <ControlAction mouse="Right-click" gamepad="Left bumper (LB / L1)">Select the shore party nearest the cursor.</ControlAction>
                    <ControlAction mouse="Left-click a party marker">Select that shore party.</ControlAction>
                </dl>
                <h3>Sailing</h3>
                <dl>
                    <ControlAction keyboard="W / S or ↑ / ↓" gamepad="Left stick up / down">Sail forward or backward.</ControlAction>
                    <ControlAction keyboard="A / D or ← / →" gamepad="Right stick left / right">Turn left or right.</ControlAction>
                    <ControlAction keyboard="E" mouse="Left-click the left cannon icon">Aim the left cannons. Activate again to fire.</ControlAction>
                    <ControlAction keyboard="Q" mouse="Left-click the right cannon icon">Aim the right cannons. Activate again to fire.</ControlAction>
                    <ControlAction keyboard="F" mouse="Left-click the helm icon" gamepad="Bottom face button (A / Cross)">Return to the helm view.</ControlAction>
                    <ControlAction mouse="Mouse wheel up / down">Raise or lower the ship camera.</ControlAction>
                </dl>
                <h3>On land</h3>
                <dl>
                    <ControlAction keyboard="W A S D or arrow keys" gamepad="Left stick">Move the camera.</ControlAction>
                    <ControlAction mouse="Move the mouse" gamepad="Right stick">Look around.</ControlAction>
                    <ControlAction gamepad="D-pad left / right">Highlight the previous or next menu option.</ControlAction>
                    <ControlAction gamepad="D-pad up">Activate the highlighted option.</ControlAction>
                    <ControlAction mouse="Left-click a menu icon">Activate that wizard, build, or placement option.</ControlAction>
                </dl>
                <h3>Wizard menu</h3>
                <dl>
                    <ControlAction keyboard="1 or E">Aim a forward spell. Activate again to cast.</ControlAction>
                    <ControlAction keyboard="2">Open the build menu.</ControlAction>
                    <ControlAction keyboard="3">Split the selected party.</ControlAction>
                    <ControlAction keyboard="4">Choose another party to merge with.</ControlAction>
                    <ControlAction keyboard="5 or Q">Aim an area spell. Activate again to cast.</ControlAction>
                </dl>
                <h3>Build menu</h3>
                <dl>
                    <ControlAction keyboard="1">Choose a wizard tower.</ControlAction>
                    <ControlAction keyboard="2">Choose a wall.</ControlAction>
                    <ControlAction keyboard="3">Choose a blacksmith.</ControlAction>
                    <ControlAction keyboard="4">Choose an apothecary.</ControlAction>
                    <ControlAction keyboard="5">Choose a lumberjack shed.</ControlAction>
                </dl>
                <h3>Building placement</h3>
                <dl>
                    <ControlAction mouse="Left-click land">Position the building preview.</ControlAction>
                    <ControlAction keyboard="1">Confirm placement.</ControlAction>
                    <ControlAction keyboard="2">Cancel placement.</ControlAction>
                </dl>
            </div>
        </details>
    );
}