uniform sampler2D uDayTexture;
uniform sampler2D uNightTexture;
uniform sampler2D uNormalTexture;
uniform sampler2D uSpecularTexture;

uniform vec3 uSunDirection;

varying vec2 vUv;
varying vec3 vNormal;
varying vec3 vWorldPosition;

void main() {

    vec3 N = normalize(vNormal);
    vec3 L = normalize(uSunDirection);
    vec3 V = normalize(cameraPosition - vWorldPosition);

    // Surface normal and tangent basis
    vec3 tangent = cross(vec3(0.0, 1.0, 0.0), N);

    if (length(tangent) < 0.001) {
        tangent = cross(vec3(1.0, 0.0, 0.0), N);
    }

    tangent = normalize(tangent);
    vec3 bitangent = normalize(cross(N, tangent));

    // Normal map
    vec3 mapNormal =
        texture2D(uNormalTexture, vUv).rgb * 2.0 - 1.0;

    mapNormal.xy *= 0.35;

    vec3 surfaceNormal = normalize(
        mat3(tangent, bitangent, N) * mapNormal
    );

    // Day and night textures
    vec3 dayColor =
        texture2D(uDayTexture, vUv).rgb;

    vec3 nightColor =
        texture2D(uNightTexture, vUv).rgb;

    float sunlight = dot(N, L);

    float dayFactor = smoothstep(
        -0.15, 0.15, sunlight
    );

    float diffuse = max(
        dot(surfaceNormal, L), 0.0
    );

    vec3 day =
        dayColor * (0.18 + diffuse * 1.25);

    vec3 night =
        dayColor * 0.015 + nightColor * 1.6;

    vec3 color = mix(night, day, dayFactor);

    // Ocean reflections
    float specularMask =
        texture2D(uSpecularTexture, vUv).r;

    vec3 H = normalize(L + V);

    float specular = pow(
        max(dot(surfaceNormal, H), 0.0),
        64.0
    );

    color += vec3(0.7, 0.85, 1.0)
        * specular
        * specularMask
        * dayFactor
        * 0.45;

    gl_FragColor = vec4(color, 1.0);

    #include <tonemapping_fragment>
    #include <colorspace_fragment>
}