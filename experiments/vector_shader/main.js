
const canvas = document.getElementById("canvas");
const gl = canvas.getContext("webgl2");

if (!gl) {
    throw new Error("WebGL 2 is not supported.");
}

// --------------------------------------------------
// Vertex shader
// --------------------------------------------------

const vertexShaderSource = `#version 300 es
precision highp float;

layout(location = 0) in vec3 aPosition;
layout(location = 1) in vec2 aUV;
layout(location = 2) in vec4 aColor;

uniform mat4 uModel;
uniform mat4 uView;
uniform mat4 uProjection;

out vec2 vUV;
out vec4 vColor;

void main() {
    vec4 worldPosition = uModel * vec4(aPosition, 1.0);

    gl_Position =
        uProjection *
        uView *
        worldPosition;

    vUV = aUV;
    vColor = aColor;
}
`;

// --------------------------------------------------
// Quad vertex data
// --------------------------------------------------

// position       UV       color
const vertices = new Float32Array([
    // First triangle
    -1, -1, 0,    0, 0,    1, 1, 1, 1,
     1, -1, 0,    1, 0,    1, 1, 1, 1,
     1,  1, 0,    1, 1,    1, 1, 1, 1,

    // Second triangle
    -1, -1, 0,    0, 0,    1, 1, 1, 1,
     1,  1, 0,    1, 1,    1, 1, 1, 1,
    -1,  1, 0,    0, 1,    1, 1, 1, 1
]);

// --------------------------------------------------
// VAO / VBO
// --------------------------------------------------

const vao = gl.createVertexArray();
gl.bindVertexArray(vao);

const vbo = gl.createBuffer();
gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW);

const stride = 9 * Float32Array.BYTES_PER_ELEMENT;

// Position
gl.enableVertexAttribArray(0);
gl.vertexAttribPointer(
    0, 3, gl.FLOAT, false, stride, 0
);

// UV
gl.enableVertexAttribArray(1);
gl.vertexAttribPointer(
    1, 2, gl.FLOAT, false, stride,
    3 * Float32Array.BYTES_PER_ELEMENT
);

// Color
gl.enableVertexAttribArray(2);
gl.vertexAttribPointer(
    2, 4, gl.FLOAT, false, stride,
    5 * Float32Array.BYTES_PER_ELEMENT
);

gl.bindVertexArray(null);

// --------------------------------------------------
// Matrix helpers
// --------------------------------------------------

function identity() {
    return new Float32Array([
        1, 0, 0, 0,
        0, 1, 0, 0,
        0, 0, 1, 0,
        0, 0, 0, 1
    ]);
}

function ortho(left, right, bottom, top, near, far) {
    return new Float32Array([
        2 / (right - left), 0, 0, 0,
        0, 2 / (top - bottom), 0, 0,
        0, 0, -2 / (far - near), 0,
        -(right + left) / (right - left),
        -(top + bottom) / (top - bottom),
        -(far + near) / (far - near),
        1
    ]);
}

// --------------------------------------------------
// Shader compilation
// --------------------------------------------------

function compileShader(type, source) {
    const shader = gl.createShader(type);

    gl.shaderSource(shader, source);
    gl.compileShader(shader);

    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        const error = gl.getShaderInfoLog(shader);
        gl.deleteShader(shader);
        throw new Error(error);
    }

    return shader;
}

function createProgram(vertexSource, fragmentSource) {
    const vertexShader = compileShader(
        gl.VERTEX_SHADER,
        vertexSource
    );

    const fragmentShader = compileShader(
        gl.FRAGMENT_SHADER,
        fragmentSource
    );

    const program = gl.createProgram();

    gl.attachShader(program, vertexShader);
    gl.attachShader(program, fragmentShader);
    gl.linkProgram(program);

    gl.deleteShader(vertexShader);
    gl.deleteShader(fragmentShader);

    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
        const error = gl.getProgramInfoLog(program);
        gl.deleteProgram(program);
        throw new Error(error);
    }

    return program;
}

// --------------------------------------------------
// Fragment shader editor
// --------------------------------------------------

const editor = document.getElementById("fragmentShader");
const errors = document.getElementById("shaderErrors");
const compileButton = document.getElementById("compileButton");

let program = null;

function compile() {
    try {
        const newProgram = createProgram(
            vertexShaderSource,
            editor.value
        );

        if (program) {
            gl.deleteProgram(program);
        }

        program = newProgram;
        errors.textContent = "";

        render();

    } catch (error) {
        errors.textContent = error.message;
    }
}

compileButton.addEventListener("click", compile);

// --------------------------------------------------
// Rendering
// --------------------------------------------------

function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const width = Math.floor(canvas.clientWidth * dpr);
    const height = Math.floor(canvas.clientHeight * dpr);

    if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
    }

    gl.viewport(0, 0, canvas.width, canvas.height);
}

function render() {
    resize();

    gl.clearColor(0.05, 0.05, 0.05, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);

    if (!program) return;

    gl.useProgram(program);

    gl.bindVertexArray(vao);

    const model = identity();
    const view = identity();

    // Orthographic projection.
    // Quad coordinates already span [-1, 1].
    const projection = ortho(
        -1, 1,
        -1, 1,
        -1, 1
    );

    gl.uniformMatrix4fv(
        gl.getUniformLocation(program, "uModel"),
        false, model
    );

    gl.uniformMatrix4fv(
        gl.getUniformLocation(program, "uView"),
        false, view
    );

    gl.uniformMatrix4fv(
        gl.getUniformLocation(program, "uProjection"),
        false, projection
    );

    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, texture);

    gl.uniform1i(
        gl.getUniformLocation(program, "uTexture"),
        0
    );

    gl.drawArrays(gl.TRIANGLES, 0, 6);

    gl.bindVertexArray(null);
}

/*
    Texturing
*/
function createTexture(width, height) {
    const data = new Uint8Array(width * height * 4);
	const pixels = [];

	for (let y = 0; y < height; y++) {
		if (pixels.length <= y)
			pixels.push([]);
		for (let x = 0; x < width; x++) {
			if (pixels[y].length <= x)
				pixels[y].push([0, 0, 0, 0]);
		}
	}
	
	pixels[0][0] = [shapes.length, 0, 0, 0];
	for (let i = 0; i < shapes.length; i++) {
		for (let j = 0; j < shapes[i].length; j++)
			pixels[i + 1][j] = shapes[i][j];
	}
	
console.log(pixels);
    for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
            const pixel = pixels[y][x];
            const index = (y * width + x) * 4;

            data[index + 0] = pixel[0]; // R
            data[index + 1] = pixel[1]; // G
            data[index + 2] = pixel[2]; // B
            data[index + 3] = pixel[3]; // A
        }
    }
console.log(data);
    const texture = gl.createTexture();

    gl.bindTexture(gl.TEXTURE_2D, texture);

    gl.texParameteri(
        gl.TEXTURE_2D,
        gl.TEXTURE_MIN_FILTER,
        gl.NEAREST
    );

    gl.texParameteri(
        gl.TEXTURE_2D,
        gl.TEXTURE_MAG_FILTER,
        gl.NEAREST
    );

    gl.texParameteri(
        gl.TEXTURE_2D,
        gl.TEXTURE_WRAP_S,
        gl.CLAMP_TO_EDGE
    );

    gl.texParameteri(
        gl.TEXTURE_2D,
        gl.TEXTURE_WRAP_T,
        gl.CLAMP_TO_EDGE
    );

    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);

    gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.RGBA8,
        width,
        height,
        0,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        data
    );

    return texture;
}

function line(x0, y0, x1, y1, cx1=0, cy1=0, cx2=0, cy2=0) {
	if (cx1 !== 0 || cy1 !== 0) {
		const l = Math.sqrt(cx1*cx1 + cy1*cy1);
		cx1 /= l;
		cy1 /= l;
	}
	if (cx2 !== 0 || cy2 !== 0) {
		const l = Math.sqrt(cx2*cx2 + cy2*cy2);
		cx2 /= l;
		cy2 /= l;
	}
	
    shapes.push([
		[x0 * 255, y0 * 255, x1 * 255, y1 * 255], 
		[(cx1 + 1) * 255 / 2, (cy1 + 1) * 255 / 2, (cx2 + 1) * 255 / 2, (cy2 + 1) * 255 / 2]
	]);
}


// --------------------------------------------------
// Initialization
// --------------------------------------------------


const shapes = [];
line(0.1, 0.1, 0.75, 0.39, 10, 10, 0, -1);

const texture = createTexture(4, 4);

window.addEventListener("resize", render);

compile();