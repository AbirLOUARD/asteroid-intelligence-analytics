uniform vec3 uSunDirection;

varying vec3 vNormal;
varying vec3 vWorldPosition;

void main() {

    vec3 N = normalize(vNormal);

    vec3 V = normalize(
        cameraPosition - vWorldPosition
    );

    float rim = pow(
        1.0 - abs(dot(N, V)),
        3.0
    );

    float sunlight = smoothstep(
        -0.3,
        0.5,
        dot(N, normalize(uSunDirection))
    );

    vec3 atmosphereColor =
        vec3(0.12, 0.45, 1.0);

    float alpha =
        rim * (0.08 + sunlight * 0.75);

    gl_FragColor = vec4(
        atmosphereColor,
        alpha
    );

    #include <colorspace_fragment>
}