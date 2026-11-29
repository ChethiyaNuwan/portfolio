// Removes the background from a photo, on this Mac. Usage: swift scripts/cutout.swift photo.jpg cutout.png
import Foundation
import Vision
import CoreImage
let args = CommandLine.arguments
let input = CIImage(contentsOf: URL(fileURLWithPath: args[1]), options: [.applyOrientationProperty: true])!
let handler = VNImageRequestHandler(ciImage: input)
let request = VNGenerateForegroundInstanceMaskRequest()
try handler.perform([request])
guard let r = request.results?.first else { fatalError("no subject found") }
let mask = CIImage(cvPixelBuffer: try r.generateScaledMaskForImage(forInstances: r.allInstances, from: handler))
// pull the edge in a few pixels and soften it, so no background colour fringes the hair and shoulders
let soft = mask.clampedToExtent()
    .applyingFilter("CIMorphologyMinimum", parameters: ["inputRadius": 4.0])
    .applyingFilter("CIGaussianBlur", parameters: ["inputRadius": 1.2])
    .cropped(to: input.extent)
let out = input.applyingFilter("CIBlendWithRedMask", parameters: ["inputBackgroundImage": CIImage.empty(), "inputMaskImage": soft])
try CIContext().writePNGRepresentation(of: out, to: URL(fileURLWithPath: args[2]), format: .RGBA8, colorSpace: CGColorSpace(name: CGColorSpace.sRGB)!)
print("size", out.extent.size)
