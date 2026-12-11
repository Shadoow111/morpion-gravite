/* Minuteur d'arrière-plan : les onglets cachés suspendent requestAnimationFrame, ce worker garde la partie vivante côté hôte. */
setInterval(function () { postMessage(0); }, 33);
