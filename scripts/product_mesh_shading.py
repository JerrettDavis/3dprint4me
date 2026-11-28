"""Preserve real mesh creases without adding or altering product geometry."""
import math


def sharp_edges(vertices, triangles, angle_degrees=35):
    """Return shared edges whose adjacent face normals exceed the crease angle."""
    adjacency = {}
    for face in triangles:
        a, b, c = (vertices[index] for index in face)
        u = [b[i] - a[i] for i in range(3)]
        v = [c[i] - a[i] for i in range(3)]
        normal = [u[1]*v[2]-u[2]*v[1], u[2]*v[0]-u[0]*v[2], u[0]*v[1]-u[1]*v[0]]
        magnitude = math.sqrt(sum(value*value for value in normal))
        if magnitude <= 1e-15:
            continue
        normal = tuple(value/magnitude for value in normal)
        for i in range(3):
            edge = tuple(sorted((face[i], face[(i+1) % 3])))
            adjacency.setdefault(edge, []).append(normal)
    threshold = math.cos(math.radians(angle_degrees))
    return {edge for edge, normals in adjacency.items()
            if len(normals) == 2 and sum(a*b for a, b in zip(*normals)) < threshold}
